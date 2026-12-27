import { createPinia } from 'pinia';
import { createApp, markRaw, reactive, type App } from 'vue';

import { createScriptIdDiv, teleportStyle } from '@util/script';
import { hasStatusPortrait, newerProfileVersion, PROFILE_FORMAT_RANGE } from '../char_info_shared/characterProfile';
import { closeProfileEditor as destroyProfileEditor, openProfileEditor } from '../char_info_profile_editor/controller';
import { projectCharInfoMessage } from '../char_info_viewer/runtime/charInfoMessage';
import { selectRecentMessageIds } from '../char_info_viewer/runtime/recentMessages';
import { preloadPortraitImages } from '../char_info_viewer/services/imagePreload';
import { resolveRemoteGalleryPresentation } from '../char_info_viewer/services/remoteGalleryService';
import { resolveCharacterProfileMatch, resolveCharacterVisualPreloadUrls } from '../char_info_viewer/services/themeService';
import { createSpeechRuntime } from './speechRuntime';
import RuntimeRoot from './RuntimeRoot.vue';
import { characterStatus, summarizeActivity, type StatusBaseline } from './characterStatus';
import { collectChangedAffinityNames, collectCurrentCharacterSnapshots, trackAffinityChanges, updateInnerThoughtInbox } from './currentCharacterLibrary';
import {
  mountCharInfoCardHosts,
  type MountedNativeCardHost,
  type NativeMessageMountDiagnostic,
} from './nativeMessageMount';
import { createPortraitRuntime, readStoryPortraits } from './portraitRuntime';
import { compareVersions, createUpdateController, describeUpdate, isStableVersion, type UpdateController } from './selfUpdate';
import {
  defaultRuntimeSettings,
  mergeRuntimeFloatingButtonPosition,
  mergeRuntimeSettings,
  normalizeRuntimeSettings,
  readRuntimeFloatingButtonPosition,
  readRuntimeSettings,
  type CharInfoFloatingButtonPosition,
  type CharInfoUiSettings,
} from './runtimeSettings';
import type { ViewerSaveFeedback } from '../char_info_viewer/types';
import type { RuntimeMessageView, RuntimeViewState } from './types';

const DIRTY_BATCH_SIZE = 3;
const DIRTY_FLUSH_DELAY_MS = 20;
const REMOUNT_LOOP_GUARD_MS = 3000;
const LIBRARY_HOST_CLASS = 'char-info-library-host';
const LEGACY_CURRENT_LIBRARY_BUTTON_NAME = '角色资料库';
const PROFILE_EDITOR_BUTTON_NAME = '角色档案编辑器';
const LEGACY_PROFILE_EDITOR_BUTTON_NAME = '角色视觉编辑';
const SETTINGS_HOST_CLASS = 'char-info-settings-host';
const SETTINGS_BUTTON_NAME = 'CharInfo 设置';
const MOUNT_LOG_PREFIX = '[CharInfo Mount]';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function resolveCharacterRemoteGalleryUrl(chatVariables: unknown, characterName: string): string {
  if (!isRecord(chatVariables) || !isRecord(chatVariables.char_info)) return '';
  const match = resolveCharacterProfileMatch(characterName, chatVariables);
  const profile = match.kind === 'matched' ? match.profile : undefined;
  if (!isRecord(profile) || typeof profile.gallery_pack_url !== 'string') return '';
  return profile.gallery_pack_url.trim();
}

type MountedMessage = {
  messageId: number;
  swipeId: number;
  sourceText: string;
  sourceElement: HTMLElement;
  cardMounts: MountedNativeCardHost[];
};

type RemountAttempt = {
  signature: string;
  attemptedAt: number;
};

type CharInfoRuntimeStopOptions = {
  restoreNativeMessages?: boolean;
};

type MountTraceLevel = 'info' | 'warn' | 'error';

export type CharInfoRuntime = {
  start(): void;
  stop(options?: CharInfoRuntimeStopOptions): void;
};

function getMessageElement(messageId: number): HTMLElement | null {
  return window.parent.document.querySelector<HTMLElement>(`#chat > .mes[mesid="${messageId}"]`);
}

function readMessage(messageId: number): { message: ChatMessage; swipeId: number } | null {
  const message = getChatMessages(messageId)[0];
  if (!message || message.role !== 'assistant' || message.is_hidden) return null;

  const swipeMessage = getChatMessages(messageId, { include_swipes: true })[0];
  const swipeId = swipeMessage && 'swipe_id' in swipeMessage ? swipeMessage.swipe_id : 0;
  return { message, swipeId };
}

export function createCharInfoRuntime(updates: UpdateController = createUpdateController({ storage: window.parent.localStorage })): CharInfoRuntime {
  const scriptVariables = getVariables({ type: 'script' });
  const settings = readRuntimeSettings(scriptVariables);
  if (settings.portraitOptions.apiKey) {
    // Older versions persisted the key. Keep it for this session only.
    updateVariablesWith(variables => {
      variables.char_info_runtime.settings.portraitOptions.apiKey = '';
      return variables;
    }, { type: 'script' });
  }
  const state = reactive<RuntimeViewState>({
    update: { ...updates.state },
    messages: [],
    visualRevision: 0,
    library: null,
    settings,
    settingsView: null,
    saveStateByCard: {},
    mountDiagnostics: [],
    portraitRevision: 0,
    portraitJobs: [],
    portraitAvailability: null,
    portraitFormat: 'anima',
  });

  const traceMount = (
    level: MountTraceLevel,
    messageId: number,
    code: string,
    details: Record<string, unknown> = {},
  ): void => {
    state.mountDiagnostics.push({ time: Date.now(), messageId, level, code, details });
    if (state.mountDiagnostics.length > 60) {
      state.mountDiagnostics.splice(0, state.mountDiagnostics.length - 60);
    }
    console[level](`${MOUNT_LOG_PREFIX} #${messageId} ${code}`, {
      time: new Date().toISOString(),
      messageId,
      code,
      ...details,
    });
  };
  const speech = createSpeechRuntime();
  const mountedMessages = new Map<number, MountedMessage>();
  const remountAttempts = new Map<number, RemountAttempt>();
  const remountRetryTimers = new Map<number, ReturnType<typeof setTimeout>>();
  const overflowWarnings = new Map<number, string>();
  const activeFloorIds = new Set<number>();
  const dirtyMessageIds = new Set<number>();
  const dirtyReasons = new Map<number, Set<string>>();
  const lifecycleDrivenMessageIds = new Set<number>();
  const eventStops: Array<() => void> = [];

  let app: App<Element> | null = null;
  let appRoot: HTMLElement | null = null;
  let destroyTeleportedStyle: (() => void) | null = null;
  let mutationObserver: MutationObserver | null = null;
  let dirtyFlushTimer: ReturnType<typeof setTimeout> | null = null;
  let rescanTimer: ReturnType<typeof setTimeout> | null = null;
  let visualRefreshTimer: ReturnType<typeof setTimeout> | null = null;
  let libraryRefreshPending = false;
  let libraryRefreshPromise: Promise<void> | null = null;
  const baselines = new Map<string, StatusBaseline>();
  let baselineFloor = -1;
  function syncActivityTarget() {
    const library = state.library;
    if (!library) return;
    const message = getMessageElement(library.messageId);
    const target = state.settings.activityDisplay === 'inline' && message?.matches('[is_user="false"]')
      ? message.querySelector<HTMLElement>('.mes_block') : null;
    library.activityTarget = target ? markRaw(target) : undefined;
  }
  const pendingAffinityNames = new Set<string>();
  let previousInnerThoughts: ReadonlyMap<string, string> | null = null;
  let lifecycleRevision = 0;
  let chatRevision = 0;
  let started = false;

  const setSaveState = (cardKey: string, phase: ViewerSaveFeedback['phase']) => {
    state.saveStateByCard[cardKey] = { phase };
  };

  const handleViewerSaveFeedback = (cardKey: string, feedback: ViewerSaveFeedback) => {
    if (feedback.phase !== 'pending' && state.saveStateByCard[cardKey]?.phase !== 'pending') return;
    setSaveState(cardKey, feedback.phase);
  };

  const closeSettings = () => {
    state.settingsView?.host.remove();
    state.settingsView = null;
  };

  const closeLibrary = () => {
    if (!state.library) return;
    state.library.listOpen = false;
    state.library.viewerOpen = false;
    state.library.viewerLoading = false;
    state.library.worldbookOpen = false;
  };

  const closeLibraryList = () => {
    if (!state.library) return;
    state.library.listOpen = false;
  };

  const closeLibraryViewer = () => {
    if (!state.library) return;
    state.library.viewerOpen = false;
    state.library.viewerLoading = false;
  };

  const closeProfileEditor = () => {
    destroyProfileEditor();
  };

  const resetLibraryForChat = () => {
    const library = state.library;
    if (!library) return;
    libraryRefreshPending = false;
    pendingAffinityNames.clear();
    library.messageId = Math.max(0, getLastMessageId());
    library.revision += 1;
    baselines.clear();
    baselineFloor = -1;
    library.activityTarget = undefined;
    library.characters = [];
    library.listOpen = false;
    library.viewerOpen = false;
    library.viewerLoading = false;
    library.worldbookOpen = false;
    library.unreadCharacterNames = [];
    library.innerThoughtInbox = [];
    previousInnerThoughts = null;
    library.loading = false;
    library.error = '';
  };

  const notifiedFormats = new Set<number>();
  const applyLibrarySnapshot = (mvuData: unknown, changedAffinityNames: readonly string[] = []) => {
    const library = state.library;
    if (!library) return;

    const chatVariables = getVariables({ type: 'chat' });
    const profiles = isRecord(chatVariables.char_info) ? chatVariables.char_info.profiles : undefined;
    if (isRecord(profiles)) {
      for (const profile of Object.values(profiles)) {
        const version = newerProfileVersion(profile);
        if (!version || notifiedFormats.has(version)) continue;
        notifiedFormats.add(version);
        toastr.warning(`检测到角色档案 v${version}，当前支持 ${PROFILE_FORMAT_RANGE}。请在「查看器设置 → 更新」检查更新。`);
      }
    }
    const baseCharacters = collectCurrentCharacterSnapshots(mvuData, chatVariables).map(character => {
      if (character.avatarUrl || hasStatusPortrait(chatVariables, character.name) ||
        resolveCharacterVisualPreloadUrls(character.name, chatVariables).length > 0 ||
        resolveCharacterRemoteGalleryUrl(chatVariables, character.name)) return character;
      const generated = portraits.libraryView(character, chatVariables, false)?.url;
      return generated ? { ...character, avatarUrl: generated } : character;
    });
    const characterNames = new Set(baseCharacters.map(character => character.name));
    const nextUnread = new Set(library.unreadCharacterNames.filter(name => characterNames.has(name)));
    changedAffinityNames.forEach(name => {
      if (characterNames.has(name)) nextUnread.add(name);
    });

    library.messageId = Math.max(0, getLastMessageId());
    library.revision += 1;
    const snapshotRevision = library.revision;
    if (baselineFloor !== library.messageId) {
      baselines.clear();
      // A user message between assistant turns may have no MVU snapshot.
      for (let id = library.messageId - 1; id >= Math.max(0, library.messageId - 2); id--) {
        const previous = collectCurrentCharacterSnapshots(Mvu.getMvuData({ type: 'message', message_id: id }));
        if (!previous.length) continue;
        for (const c of previous) baselines.set(c.name, { messageId: id, status: characterStatus(c) });
        break;
      }
      baselineFloor = library.messageId;
    }
    for (const c of baseCharacters) {
      if (!baselines.has(c.name)) baselines.set(c.name, { messageId: library.messageId, status: characterStatus(c) });
      c.baseline = baselines.get(c.name);
    }
    trackAffinityChanges(baseCharacters, library.characters, library.messageId);
    library.characters = baseCharacters;
    syncActivityTarget();
    library.unreadCharacterNames = Array.from(nextUnread);
    const innerThoughts = new Map(baseCharacters.map(({ name, innerThought }) => [name, innerThought]));
    library.innerThoughtInbox = updateInnerThoughtInbox(library.innerThoughtInbox, previousInnerThoughts, innerThoughts);
    previousInnerThoughts = innerThoughts;
    library.error = '';

    void Promise.all(
      baseCharacters.map(async character => {
        const remoteUrl = resolveCharacterRemoteGalleryUrl(chatVariables, character.name);
        if (!remoteUrl) return;
        // Opening the library triggers a fresh snapshot. While closed, only visible activity needs avatars.
        if ((!library.listOpen || library.worldbookOpen) &&
          (!library.activityTarget || summarizeActivity(character).priority <= 0)) return;
        const presentation = await resolveRemoteGalleryPresentation(remoteUrl).catch(() => null);
        if (!started || state.library !== library || library.revision !== snapshotRevision) return;
        const generated = !presentation?.gallery.length && !character.avatarUrl && !hasStatusPortrait(chatVariables, character.name)
          && resolveCharacterVisualPreloadUrls(character.name, chatVariables).length === 0
          ? portraits.libraryView(character, chatVariables, false)?.url
          : '';
        const avatarUrl = presentation?.avatarUrl || generated;
        if (!avatarUrl) return;
        library.characters = library.characters.map(current =>
          current.name === character.name ? { ...current, avatarUrl } : current,
        );
      }),
    );
  };

  const runLibraryRefresh = async (library: NonNullable<RuntimeViewState['library']>) => {
    library.loading = true;
    library.error = '';
    try {
      while (libraryRefreshPending || pendingAffinityNames.size > 0) {
        libraryRefreshPending = false;
        const unreadNamesForRefresh = Array.from(pendingAffinityNames);
        pendingAffinityNames.clear();

        await waitGlobalInitialized('Mvu');
        if (!started || state.library !== library) return;

        await applyLibrarySnapshot(Mvu.getMvuData({ type: 'message', message_id: 'latest' }), unreadNamesForRefresh);
      }
    } catch (error) {
      if (state.library !== library) return;
      console.error('[CharInfo Runtime] 当前角色资料读取失败：', error);
      library.characters = [];
      library.error = `读取失败：${error instanceof Error ? error.message : String(error)}`;
    } finally {
      if (state.library === library) library.loading = false;
      libraryRefreshPromise = null;
    }
  };

  const refreshLibrary = (changedAffinityNames: readonly string[] = []): Promise<void> => {
    const library = state.library;
    if (!library) return Promise.resolve();
    changedAffinityNames.forEach(name => pendingAffinityNames.add(name));
    libraryRefreshPending = true;
    libraryRefreshPromise ??= runLibraryRefresh(library);
    return libraryRefreshPromise;
  };
  const portraits = createPortraitRuntime(state, () => void refreshLibrary());

  const openLibraryList = () => {
    if (!started) return;
    closeProfileEditor();
    closeSettings();
    if (!state.library) return;
    state.library.worldbookOpen = false;
    state.library.listOpen = true;
    void refreshLibrary();
  };

  const readInnerThoughtInbox = () => {
    if (!state.library) return;
    for (const update of state.library.innerThoughtInbox) update.unread = false;
  };

  const openLibraryCharacter = async (name: string) => {
    const library = state.library;
    if (!library?.characters.some(character => character.name === name)) return;
    library.unreadCharacterNames = library.unreadCharacterNames.filter(characterName => characterName !== name);
    library.listOpen = true;
    const thought = library.innerThoughtInbox.find(entry => entry.name === name);
    if (thought) thought.unread = false;
    library.viewerOpen = true;
    library.viewerLoading = true;
    try {
      await refreshLibrary();
      if (!started || state.library !== library || !library.viewerOpen) return;
      if (!library.characters.some(character => character.name === name)) {
        library.viewerOpen = false;
        return;
      }

      const chatVariables = getVariables({ type: 'chat' });
      const sourcePriorities = state.settings.imageSourcePriorityEnabled ? state.settings.imageSourcePriority : [];
      void preloadPortraitImages(resolveCharacterVisualPreloadUrls(name, chatVariables, 3, sourcePriorities));
    } finally {
      if (state.library === library) library.viewerLoading = false;
    }
  };

  const updateLibraryButtonPosition = (position: CharInfoFloatingButtonPosition) => {
    const library = state.library;
    if (!library) return;
    library.floatingButtonPosition = position;
    replaceVariables(mergeRuntimeFloatingButtonPosition(getVariables({ type: 'script' }), position), {
      type: 'script',
    });
  };

  const initializeLibrary = () => {
    if (state.library) return;
    const host = window.parent.document.createElement('div');
    host.className = LIBRARY_HOST_CLASS;
    host.dataset.charInfoLibrary = '';
    window.parent.document.body.appendChild(host);
    state.library = {
      host: markRaw(host),
      messageId: Math.max(0, getLastMessageId()),
      revision: 0,
      characters: [],
      listOpen: false,
      viewerOpen: false,
      viewerLoading: false,
      worldbookOpen: false,
      unreadCharacterNames: [],
      innerThoughtInbox: [],
      floatingButtonPosition: readRuntimeFloatingButtonPosition(getVariables({ type: 'script' })),
      loading: false,
      error: '',
    };
  };

  const destroyLibrary = () => {
    libraryRefreshPending = false;
    pendingAffinityNames.clear();
    previousInnerThoughts = null;
    state.library?.host.remove();
    state.library = null;
  };

  const updateSettings = (value: CharInfoUiSettings): CharInfoUiSettings => {
    const nextSettings = normalizeRuntimeSettings(value);
    state.settings.dialogueMode = nextSettings.dialogueMode;
    state.settings.subtextMode = nextSettings.subtextMode;
    state.settings.thoughtEnabled = nextSettings.thoughtEnabled;
    state.settings.thoughtTheme = nextSettings.thoughtTheme;
    state.settings.activeFloorLimit = nextSettings.activeFloorLimit;
    state.settings.maxCardsPerMessage = nextSettings.maxCardsPerMessage;
    state.settings.unlimitedCardsPerMessage = nextSettings.unlimitedCardsPerMessage;
    state.settings.effectsEnabled = nextSettings.effectsEnabled;
    state.settings.imgbedSite = nextSettings.imgbedSite;
    state.settings.forceMobileLayout = nextSettings.forceMobileLayout;
    state.settings.activityDisplay = nextSettings.activityDisplay;
    state.settings.normalCardStyle = nextSettings.normalCardStyle;
    state.settings.themeMode = nextSettings.themeMode;
    state.settings.fontSizeAdjustment = nextSettings.fontSizeAdjustment;
    state.settings.debugEnabled = nextSettings.debugEnabled;
    state.settings.collapseModeEnabled = nextSettings.collapseModeEnabled;
    state.settings.alwaysExpandRules = nextSettings.alwaysExpandRules;
    state.settings.autoCollapseRules = nextSettings.autoCollapseRules;
    state.settings.levelGapCollapseEnabled = nextSettings.levelGapCollapseEnabled;
    state.settings.levelGapCollapseThreshold = nextSettings.levelGapCollapseThreshold;
    state.settings.imageSourcePriorityEnabled = nextSettings.imageSourcePriorityEnabled;
    state.settings.imageSourcePriority = nextSettings.imageSourcePriority;
    state.settings.portraitProvider = nextSettings.portraitProvider;
    state.settings.autoGeneratePortraits = nextSettings.autoGeneratePortraits;
    state.settings.portraitRewriteInstructions = nextSettings.portraitRewriteInstructions;
    state.settings.portraitOptions = nextSettings.portraitOptions;
    state.settings.autoUpdateEnabled = nextSettings.autoUpdateEnabled;
    updates.setAutoUpdate(nextSettings.autoUpdateEnabled);
    portraits.settingsChanged();
    replaceVariables(mergeRuntimeSettings(getVariables({ type: 'script' }), nextSettings), { type: 'script' });
    scanRecentFloors();
    return nextSettings;
  };

  const resetSettings = (): CharInfoUiSettings => updateSettings(defaultRuntimeSettings());

  const openWorldbookLibrary = () => {
    if (!started) return;
    closeProfileEditor();
    closeSettings();
    if (!state.library) return;
    state.library.listOpen = true;
    state.library.worldbookOpen = true;
  };

  const closeWorldbookLibrary = () => {
    closeLibrary();
  };

  const openCurrentChatLibrary = () => {
    openLibraryList();
  };

  const checkProfileUpdate = async () => {
    await updates.check(true);
    return describeUpdate(updates.state, state.settings.autoUpdateEnabled);
  };

  const editWorldbookCharacter = (worldbookName: string, entryUid?: number) => {
    try {
      openProfileEditor({
        worldbookName,
        entryUid,
        imgbedSite: state.settings.imgbedSite,
        forceMobileLayout: state.settings.forceMobileLayout,
        themeMode: state.settings.themeMode,
        fontSizeAdjustment: state.settings.fontSizeAdjustment,
        debugEnabled: state.settings.debugEnabled,
        onCheckUpdate: checkProfileUpdate,
        onForceRefresh: forceRefreshCharInfo,
        onReturnToLibrary: () => {
          closeProfileEditor();
          openWorldbookLibrary();
        },
      });
      closeWorldbookLibrary();
    } catch (error) {
      console.error('[CharInfo Runtime] 角色档案编辑器打开失败：', error);
      toastr.warning('角色档案编辑器暂时无法打开。');
    }
  };

  const editCurrentChatCharacterProfile = (characterName: string) => {
    const name = characterName.trim();
    try {
      openProfileEditor({
        ...(name ? { initialCharacterName: name } : {}),
        imgbedSite: state.settings.imgbedSite,
        forceMobileLayout: state.settings.forceMobileLayout,
        themeMode: state.settings.themeMode,
        fontSizeAdjustment: state.settings.fontSizeAdjustment,
        debugEnabled: state.settings.debugEnabled,
        onCheckUpdate: checkProfileUpdate,
        onForceRefresh: forceRefreshCharInfo,
        onReturnToLibrary: () => {
          closeProfileEditor();
          if (name) openLibraryCharacter(name);
          else openCurrentChatLibrary();
        },
      });
      closeLibrary();
    } catch (error) {
      console.error('[CharInfo Runtime] 角色档案编辑器打开失败：', error);
      toastr.warning('角色档案编辑器暂时无法打开。');
    }
  };

  const openSettings = () => {
    if (!started) return;
    // Keep the originating library mounted and inert until settings close.
    if (state.settingsView) return;
    portraits.updateAvailability();

    const host = window.parent.document.createElement('div');
    host.className = SETTINGS_HOST_CLASS;
    host.dataset.charInfoSettings = '';
    window.parent.document.body.appendChild(host);
    state.settingsView = { host: markRaw(host) };
  };

  const cancelRemountRetry = (messageId: number) => {
    const timer = remountRetryTimers.get(messageId);
    if (!timer) return;
    clearTimeout(timer);
    remountRetryTimers.delete(messageId);
  };

  const removeMessage = (messageId: number) => {
    cancelRemountRetry(messageId);
    const mounted = mountedMessages.get(messageId);
    if (mounted) {
      mountedMessages.delete(messageId);
    }

    const viewIndex = state.messages.findIndex(message => message.messageId === messageId);
    if (viewIndex >= 0) state.messages.splice(viewIndex, 1);
    mounted?.cardMounts
      .slice()
      .reverse()
      .forEach(cardMount => cardMount.restore());
  };

  const clearMessages = () => {
    speech.clear();
    Array.from(mountedMessages.keys()).forEach(removeMessage);
    remountRetryTimers.forEach(timer => clearTimeout(timer));
    remountRetryTimers.clear();
    remountAttempts.clear();
    overflowWarnings.clear();
    activeFloorIds.clear();
    dirtyMessageIds.clear();
    dirtyReasons.clear();
    lifecycleDrivenMessageIds.clear();
  };

  const restoreNativeMessageDisplays = (messageIds: readonly number[]) => {
    messageIds.forEach(messageId => {
      const messageElement = getMessageElement(messageId);
      if (!messageElement || messageElement.querySelector('#curEditTextarea')) return;

      void refreshOneMessage(messageId, $(messageElement)).catch(error => {
        console.warn(`[CharInfo Runtime] 第 ${messageId} 楼关闭后恢复原生显示失败：`, error);
      });
    });
  };

  const upsertView = (view: RuntimeMessageView) => {
    const index = state.messages.findIndex(message => message.messageId === view.messageId);
    if (index >= 0) {
      state.messages[index] = view;
    } else {
      state.messages.push(view);
      state.messages.sort((left, right) => left.messageId - right.messageId);
    }
  };

  const renderMessage = (messageId: number, trigger = 'unknown', lifecycleDriven = false) => {
    cancelRemountRetry(messageId);
    if (!activeFloorIds.has(messageId)) {
      speech.remove(messageId);
      removeMessage(messageId);
      return;
    }

    const source = readMessage(messageId);
    const messageElement = getMessageElement(messageId);
    const sourceElement = messageElement?.querySelector<HTMLElement>('.mes_text') ?? null;
    if (!source || !sourceElement) {
      if (source?.message.message.includes('<char_info')) {
        traceMount('warn', messageId, 'MESSAGE_DOM_UNAVAILABLE', {
          trigger,
          hasMessageElement: Boolean(messageElement),
          hasMessageTextElement: Boolean(sourceElement),
        });
      }
      speech.remove(messageId);
      removeMessage(messageId);
      return;
    }
    if (messageElement.querySelector('#curEditTextarea')) {
      if (source.message.message.includes('<char_info')) {
        traceMount('info', messageId, 'SKIP_EDITING', { trigger });
      }
      speech.remove(messageId);
      removeMessage(messageId);
      return;
    }

    speech.render(messageId, sourceElement, source.message.message, source.swipeId, state.settings, state.visualRevision);
    const maxCards = state.settings.unlimitedCardsPerMessage
      ? Number.MAX_SAFE_INTEGER
      : state.settings.maxCardsPerMessage;
    const projection = projectCharInfoMessage({
      messageId,
      swipeId: source.swipeId,
      text: source.message.message,
      maxCards,
    });
    if (projection.overflow) {
      const warningSignature = `${source.swipeId}:${state.settings.maxCardsPerMessage}:${source.message.message}`;
      if (overflowWarnings.get(messageId) !== warningSignature) {
        overflowWarnings.set(messageId, warningSignature);
        toastr.warning(
          `第 ${messageId} 楼的 CharInfo 数量超过当前上限 ${state.settings.maxCardsPerMessage}。可在「渲染与性能」调整「单层最大渲染数量」，设为 0 即可解除限制。`,
        );
      }
      console.warn(`[CharInfo Runtime] 第 ${messageId} 楼包含过多 char_info，已保留原始消息。`);
      removeMessage(messageId);
      return;
    }
    overflowWarnings.delete(messageId);
    if (projection.cards.length === 0) {
      removeMessage(messageId);
      return;
    }

    const current = mountedMessages.get(messageId);
    if (
      current &&
      current.sourceElement === sourceElement &&
      current.cardMounts.every(cardMount => cardMount.host.isConnected) &&
      current.swipeId === source.swipeId &&
      current.sourceText === source.message.message
    ) {
      return;
    }

    const sourceSignature = `${source.swipeId}:${source.message.message}`;
    traceMount('info', messageId, 'MOUNT_ATTEMPT', {
      trigger,
      cardCount: projection.cards.length,
      hadPreviousMount: Boolean(current),
      sourceElementConnected: sourceElement.isConnected,
      previousHostsConnected: current ? current.cardMounts.filter(cardMount => cardMount.host.isConnected).length : 0,
      previousHostCount: current?.cardMounts.length ?? 0,
    });
    if (current) {
      if (!lifecycleDriven) {
        const previousAttempt = remountAttempts.get(messageId);
        const now = Date.now();
        if (previousAttempt?.signature === sourceSignature && now - previousAttempt.attemptedAt < REMOUNT_LOOP_GUARD_MS) {
          const retryInMs = REMOUNT_LOOP_GUARD_MS - (now - previousAttempt.attemptedAt);
          traceMount('warn', messageId, 'REMOUNT_LOOP_GUARD', {
            trigger,
            elapsedMs: now - previousAttempt.attemptedAt,
            guardMs: REMOUNT_LOOP_GUARD_MS,
            retryInMs,
          });
          console.warn(
            `[CharInfo Runtime] 第 ${messageId} 楼在没有新的 SillyTavern 渲染事件时连续失去挂载点，将在冷却后重试以避免渲染循环。`,
          );
          removeMessage(messageId);
          scheduleRemountRetry(messageId, retryInMs);
          return;
        }
        remountAttempts.set(messageId, { signature: sourceSignature, attemptedAt: now });
      } else {
        remountAttempts.delete(messageId);
      }
      removeMessage(messageId);
    } else {
      remountAttempts.delete(messageId);
    }

    const cardMounts = mountCharInfoCardHosts(sourceElement, projection.cards, {
      onDiagnostic: (diagnostic: NativeMessageMountDiagnostic) => {
        traceMount(diagnostic.code === 'MOUNT_SUCCESS' ? 'info' : 'warn', messageId, diagnostic.code, {
          trigger,
          ...diagnostic.details,
        });
      },
    });
    if (!cardMounts) {
      console.warn(`[CharInfo Runtime] 第 ${messageId} 楼无法安全定位 char_info，已保留原生消息。`);
      removeMessage(messageId);
      return;
    }

    const mounted: MountedMessage = {
      messageId,
      swipeId: source.swipeId,
      sourceText: source.message.message,
      sourceElement,
      cardMounts,
    };
    mountedMessages.set(messageId, mounted);

    const storyPortraits = readStoryPortraits(messageId, source.swipeId, projection.cards);
    upsertView({
      messageId,
      renderKey: projection.cards.map(card => card.renderKey).join('|'),
      cards: projection.cards.map((card, index) => ({
        key: card.id,
        saveKey: `${chatRevision}:${card.renderKey}`,
        renderKey: card.renderKey,
        yamlText: card.content,
        host: markRaw(cardMounts[index].host),
        portrait: storyPortraits.get(card.renderKey),
      })),
    });
  };

  const refreshMountedCharInfoCards = () => {
    if (!started) return;

    state.visualRevision += 1;
    const messageIds = Array.from(activeFloorIds);
    messageIds.forEach(messageId => {
      remountAttempts.delete(messageId);
      removeMessage(messageId);
    });
    messageIds.forEach(messageId => {
      try {
        renderMessage(messageId, 'force-refresh');
      } catch (error) {
        console.error(`[CharInfo Runtime] 第 ${messageId} 楼强制刷新失败：`, error);
      }
    });
  };

  const scheduleVisualCardRefresh = () => {
    if (visualRefreshTimer || !started) return;
    visualRefreshTimer = setTimeout(() => {
      visualRefreshTimer = null;
      refreshMountedCharInfoCards();
    }, 0);
  };

  const forceRefreshCharInfo = async () => {
    await refreshLibrary();
    refreshMountedCharInfoCards();
  };

  const flushDirtyMessages = () => {
    dirtyFlushTimer = null;
    if (!started) return;

    const batch = Array.from(dirtyMessageIds).slice(0, DIRTY_BATCH_SIZE);
    batch.forEach(messageId => dirtyMessageIds.delete(messageId));
    batch.forEach(messageId => {
      const trigger = Array.from(dirtyReasons.get(messageId) ?? ['unknown']).join(',');
      const lifecycleDriven = lifecycleDrivenMessageIds.delete(messageId);
      dirtyReasons.delete(messageId);
      try {
        renderMessage(messageId, trigger, lifecycleDriven);
      } catch (error) {
        traceMount('error', messageId, 'RENDER_THROWN', {
          trigger,
          error: error instanceof Error ? error.message : String(error),
        });
        console.error(`[CharInfo Runtime] 第 ${messageId} 楼渲染失败：`, error);
        removeMessage(messageId);
      }
    });

    if (dirtyMessageIds.size > 0) {
      dirtyFlushTimer = setTimeout(flushDirtyMessages, DIRTY_FLUSH_DELAY_MS);
    }
  };

  const enqueueMessage = (
    messageId: number,
    reason = 'unspecified',
    options: { lifecycleDriven?: boolean } = {},
  ) => {
    if (!Number.isInteger(messageId) || messageId < 0) return;
    dirtyMessageIds.add(messageId);
    if (options.lifecycleDriven) lifecycleDrivenMessageIds.add(messageId);
    const reasons = dirtyReasons.get(messageId) ?? new Set<string>();
    reasons.add(reason);
    dirtyReasons.set(messageId, reasons);
    if (!dirtyFlushTimer) {
      dirtyFlushTimer = setTimeout(flushDirtyMessages, DIRTY_FLUSH_DELAY_MS);
    }
  };

  const scheduleRemountRetry = (messageId: number, delayMs: number) => {
    if (remountRetryTimers.has(messageId)) return;
    const timer = setTimeout(() => {
      remountRetryTimers.delete(messageId);
      if (!started || !activeFloorIds.has(messageId)) return;
      remountAttempts.delete(messageId);
      enqueueMessage(messageId, 'remount-guard-cooldown');
    }, Math.max(0, delayMs));
    remountRetryTimers.set(messageId, timer);
  };

  const applyRecentFloorIds = (messageIds: readonly number[]) => {
    const recentIds = selectRecentMessageIds(messageIds, state.settings.activeFloorLimit);
    activeFloorIds.clear();
    recentIds.forEach(messageId => activeFloorIds.add(messageId));
    speech.retain(activeFloorIds);
    Array.from(mountedMessages.keys()).forEach(messageId => {
      if (!activeFloorIds.has(messageId)) removeMessage(messageId);
    });
    recentIds.forEach(messageId => enqueueMessage(messageId, 'recent-scan'));
  };

  const scanRecentFloors = () => {
    syncActivityTarget();
    const messageIds = Array.from(window.parent.document.querySelectorAll<HTMLElement>('#chat > .mes'))
      .map(element => Number(element.getAttribute('mesid')))
      .filter(Number.isInteger);
    applyRecentFloorIds(messageIds);
  };

  const advanceRecentFloor = (messageId: number) => {
    applyRecentFloorIds([...activeFloorIds, messageId].sort((left, right) => left - right));
  };

  const scheduleRecentScan = () => {
    if (rescanTimer) clearTimeout(rescanTimer);
    rescanTimer = setTimeout(() => {
      rescanTimer = null;
      scanRecentFloors();
    }, 0);
  };

  const listen = <T extends EventType>(event: T, listener: ListenerType[T]) => {
    const subscription = eventOn(event, listener);
    eventStops.push(() => subscription.stop());
  };

  const observeMessageDom = () => {
    const chat = window.parent.document.querySelector('#chat');
    if (!chat) return;

    mutationObserver = new window.parent.MutationObserver(mutations => {
      if (mountedMessages.size === 0 && !speech.size) return;
      const changedMessageIds = new Set<number>();

      mutations.forEach(mutation => {
        const target = mutation.target.nodeType === 1 ? (mutation.target as Element) : mutation.target.parentElement;
        if (!target || target.closest('[data-char-info-runtime-owned]')) return;

        const messageElement = target.closest<HTMLElement>('#chat > .mes');
        const messageId = Number(messageElement?.getAttribute('mesid'));
        if (Number.isInteger(messageId)) changedMessageIds.add(messageId);
      });

      changedMessageIds.forEach(messageId => {
        if (speech.disconnected(messageId)) enqueueMessage(messageId, 'speech-host-disconnected');
        const mounted = mountedMessages.get(messageId);
        if (!mounted) return;
        if (!mounted.sourceElement.isConnected || mounted.cardMounts.some(cardMount => !cardMount.host.isConnected)) {
          traceMount('warn', messageId, 'HOST_DISCONNECTED', {
            sourceElementConnected: mounted.sourceElement.isConnected,
            connectedHosts: mounted.cardMounts.filter(cardMount => cardMount.host.isConnected).length,
            hostCount: mounted.cardMounts.length,
          });
          enqueueMessage(messageId, 'dom-host-disconnected');
        }
      });
    });
    mutationObserver.observe(chat, { childList: true, subtree: true });
  };

  const bindEvents = () => {
    listen(tavern_events.USER_MESSAGE_RENDERED, messageId => {
      advanceRecentFloor(messageId);
    });
    listen(tavern_events.CHARACTER_MESSAGE_RENDERED, messageId => {
      advanceRecentFloor(messageId);
      enqueueMessage(messageId, 'CHARACTER_MESSAGE_RENDERED', { lifecycleDriven: true });
      if (messageId === getLastMessageId()) void refreshLibrary();
    });
    listen(tavern_events.MESSAGE_RECEIVED, messageId => {
      advanceRecentFloor(messageId);
      enqueueMessage(messageId, 'MESSAGE_RECEIVED', { lifecycleDriven: true });
      portraits.messageReceived(messageId);
    });
    listen(tavern_events.GENERATION_STARTED, (type, _options, dryRun) => portraits.generationStarted(type, dryRun));
    listen(tavern_events.GENERATION_STOPPED, portraits.generationStopped);
    listen(tavern_events.GENERATION_ENDED, messageId => {
      enqueueMessage(messageId, 'GENERATION_ENDED', { lifecycleDriven: true });
      void refreshLibrary();
      portraits.generationEnded();
    });
    listen(tavern_events.MESSAGE_EDITED, messageId => {
      portraits.invalidateMessage(messageId);
      if (messageId === getLastMessageId()) void refreshLibrary();
      enqueueMessage(messageId, 'MESSAGE_EDITED', { lifecycleDriven: true });
    });
    listen(tavern_events.MESSAGE_UPDATED, messageId => {
      enqueueMessage(messageId, 'MESSAGE_UPDATED', { lifecycleDriven: true });
      if (messageId === getLastMessageId()) void refreshLibrary();
    });
    listen(tavern_events.MESSAGE_SWIPED, messageId => {
      portraits.invalidateMessage(messageId);
      enqueueMessage(messageId, 'MESSAGE_SWIPED', { lifecycleDriven: true });
      void refreshLibrary();
    });
    listen(tavern_events.MESSAGE_DELETED, messageId => {
      portraits.invalidateMessage(messageId);
      speech.remove(messageId);
      removeMessage(messageId);
      baselineFloor = -1;
      void refreshLibrary();
      scheduleRecentScan();
    });
    listen(tavern_events.CHAT_CHANGED, () => {
      chatRevision += 1;
      state.saveStateByCard = {};
      portraits.reset();
      closeProfileEditor();
      resetLibraryForChat();
      closeSettings();
      clearMessages();
      state.mountDiagnostics = [];
      scheduleRecentScan();
      void refreshLibrary();
    });
    listen(tavern_events.MORE_MESSAGES_LOADED, scheduleRecentScan);
  };

  return {
    start() {
      if (started) return;
      started = true;
      const startRevision = ++lifecycleRevision;
      const scriptVariables = getVariables({ type: 'script' });
      const namespace = isRecord(scriptVariables.char_info_runtime) ? scriptVariables.char_info_runtime : {};
      const storedSettings = isRecord(namespace.settings) ? namespace.settings : {};
      if (storedSettings.autoUpdateConsentVersion !== 1) {
        replaceVariables(mergeRuntimeSettings(scriptVariables, state.settings), { type: 'script' });
      }
      updates.setAutoUpdate(state.settings.autoUpdateEnabled);
      let notifiedVersion: string | null = null;
      eventStops.push(updates.subscribe(view => {
        state.update = view;
        if (!view.installing && isStableVersion(view.currentVersion) && isStableVersion(view.latestVersion) &&
          compareVersions(view.latestVersion, view.currentVersion) > 0 && notifiedVersion !== view.latestVersion) {
          notifiedVersion = view.latestVersion;
          toastr.info(`发现角色管理库 ${view.latestVersion}，可在「查看器设置 → 更新」选择是否更新。`);
        }
      }));

      initializeLibrary();
      portraits.updateAvailability();
      window.parent.addEventListener('st-baibai-image:ready', portraits.updateAvailability);
      eventStops.push(() => window.parent.removeEventListener('st-baibai-image:ready', portraits.updateAvailability));
      const $appRoot = createScriptIdDiv().addClass('char-info-runtime-root').appendTo('body');
      appRoot = $appRoot[0];
      destroyTeleportedStyle = teleportStyle().destroy;
      app = createApp(RuntimeRoot, {
        state,
        updates,
        portraits,
        onCloseLibrary: closeLibrary,
        onCloseLibraryViewer: closeLibraryViewer,
        onRefreshLibrary: () => void forceRefreshCharInfo(),
        onReadInnerThoughtInbox: readInnerThoughtInbox,
        onOpenLibraryList: openLibraryList,
        onOpenLibraryCharacter: openLibraryCharacter,
        onOpenWorldbookLibrary: openWorldbookLibrary,
        onCloseWorldbookLibrary: closeWorldbookLibrary,
        onOpenCurrentChatLibrary: openCurrentChatLibrary,
        onEditWorldbookCharacter: editWorldbookCharacter,
        onEditCurrentChatCharacterProfile: editCurrentChatCharacterProfile,
        onMoveLibraryButton: updateLibraryButtonPosition,
        onOpenSettings: openSettings,
        onCloseSettings: closeSettings,
        onUpdateSettings: updateSettings,
        onResetSettings: resetSettings,
        saveFeedbackHandler: handleViewerSaveFeedback,
      }).use(createPinia());
      app.mount(appRoot);

      updateScriptButtonsWith(buttons =>
        buttons.filter(
          button =>
            button.name !== PROFILE_EDITOR_BUTTON_NAME &&
            button.name !== LEGACY_PROFILE_EDITOR_BUTTON_NAME &&
            button.name !== LEGACY_CURRENT_LIBRARY_BUTTON_NAME &&
            button.name !== '世界书角色库' &&
            button.name !== SETTINGS_BUTTON_NAME,
        ),
      );
      bindEvents();
      observeMessageDom();
      scanRecentFloors();
      void waitGlobalInitialized('Mvu').then(() => {
        if (!started || lifecycleRevision !== startRevision) return;
        listen(Mvu.events.VARIABLE_INITIALIZED, () => {
          void refreshLibrary();
          scheduleVisualCardRefresh();
        });
        listen(Mvu.events.VARIABLE_UPDATE_ENDED, (variables, variablesBeforeUpdate) => {
          void refreshLibrary(collectChangedAffinityNames(variables, variablesBeforeUpdate));
          scheduleVisualCardRefresh();
          portraits.mvuUpdated(variables, variablesBeforeUpdate);
        });
        void refreshLibrary();
        scheduleVisualCardRefresh();
      });
    },

    stop(options = {}) {
      if (!started) return;
      started = false;
      lifecycleRevision += 1;
      portraits.reset();
      const mountedMessageIds = options.restoreNativeMessages === false ? [] : Array.from(mountedMessages.keys());

      if (dirtyFlushTimer) clearTimeout(dirtyFlushTimer);
      if (rescanTimer) clearTimeout(rescanTimer);
      if (visualRefreshTimer) clearTimeout(visualRefreshTimer);
      state.saveStateByCard = {};
      dirtyFlushTimer = null;
      rescanTimer = null;
      visualRefreshTimer = null;
      mutationObserver?.disconnect();
      mutationObserver = null;
      eventStops.splice(0).forEach(stop => stop());
      closeProfileEditor();
      closeLibrary();
      closeSettings();
      clearMessages();
      app?.unmount();
      app = null;
      destroyLibrary();
      appRoot?.remove();
      appRoot = null;
      destroyTeleportedStyle?.();
      destroyTeleportedStyle = null;
      restoreNativeMessageDisplays(mountedMessageIds);
    },
  };
}
