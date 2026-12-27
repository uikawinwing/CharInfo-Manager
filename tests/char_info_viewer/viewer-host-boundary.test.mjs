import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const repoRoot = new URL('../../', import.meta.url);
const appSource = await readFile(new URL('src/char_info_viewer/App.vue', repoRoot), 'utf8');
const defaultSheetSource = await readFile(
  new URL('src/char_info_viewer/components/DefaultCharacterSheet.vue', repoRoot),
  'utf8',
);
const specialSheetSource = await readFile(
  new URL('src/char_info_viewer/components/illustrated/default/IllustratedDefaultSheet.vue', repoRoot),
  'utf8',
);
const runtimeSource = await readFile(new URL('src/char_info_viewer_runtime/runtime.ts', repoRoot), 'utf8');
const runtimeRootSource = await readFile(new URL('src/char_info_viewer_runtime/RuntimeRoot.vue', repoRoot), 'utf8');
const nativeMountSource = await readFile(
  new URL('src/char_info_viewer_runtime/nativeMessageMount.ts', repoRoot),
  'utf8',
);

test('viewer requires immutable YAML and message context from the script host', () => {
  assert.match(appSource, /defineProps<\{[\s\S]*?yamlText: string;[\s\S]*?messageId: number;[\s\S]*?\}>/);
  assert.match(appSource, /const yamlText = props\.yamlText\.trim\(\)/);
  assert.doesNotMatch(appSource, /data-source|\$1|props\.yamlText !== undefined/);
  assert.match(appSource, /message_id: Math\.max\(0, getLastMessageId\(\)\)/);
  assert.match(appSource, /'viewer-root-embedded': props\.embedded/);
});

test('viewer scopes theme variables to its own card root', () => {
  assert.match(appSource, /ref="viewerRootRef"/);
  assert.match(appSource, /if \(viewerRootRef\.value\) applyTheme\(theme\.value, viewerRootRef\.value\)/);
});

test('multiple cards do not repeat static viewer element ids in the host document', () => {
  assert.doesNotMatch(appSource, /id="(?:particle-canvas|import-action-(?:btn|menu))"/);
  assert.doesNotMatch(defaultSheetSource, /id="(?:particle-canvas|import-action-(?:btn|menu))"/);
  assert.doesNotMatch(specialSheetSource, /id="import-action-menu"/);
});

test('兼容入口 IllustratedCharacterSheet 只做转发，不持有实现', async () => {
  const wrapperSource = await readFile(
    new URL('src/char_info_viewer/components/illustrated/IllustratedCharacterSheet.vue', repoRoot),
    'utf8',
  );

  assert.match(wrapperSource, /import IllustratedDefaultSheet from '\.\/default\/IllustratedDefaultSheet\.vue'/);
  assert.match(wrapperSource, /<IllustratedDefaultSheet/);
  // 五个 emit 必须逐个显式转发，否则调用方会静默收不到事件。
  for (const [kebab, camel] of [
    ['toggle-attribute-formula', 'toggleAttributeFormula'],
    ['toggle-import-menu', 'toggleImportMenu'],
    ['import-mvu', 'importMvu'],
    ['import-worldbook', 'importWorldbook'],
    ['fallback-to-default', 'fallbackToDefault'],
  ]) {
    assert.match(wrapperSource, new RegExp(`@${kebab}="emit\\('${camel}'`));
  }
  // 兼容层不得携带任何实现。
  assert.doesNotMatch(wrapperSource, /<style/);
  assert.doesNotMatch(wrapperSource, /illustrated-portrait-pane/);
  assert.doesNotMatch(wrapperSource, /useIllustrated(?:Portrait|SheetController)/);
});

test('默认立绘角色卡 renderer 的实现在 default/ 目录内', async () => {
  assert.match(specialSheetSource, /:is="portraitModule"/);
  assert.match(specialSheetSource, /useIllustratedSheetController\(/);
  assert.match(specialSheetSource, /<style scoped/);
});

test('vNext runtime mounts cards through local displayed-text ranges', () => {
  assert.equal(runtimeSource.match(/\bcreateApp\(/g)?.length, 1);
  assert.doesNotMatch(runtimeSource, /createElement\(['"]iframe['"]\)|<iframe|srcdoc/i);
  assert.match(runtimeSource, /createScriptIdDiv\(\)\.addClass\('char-info-runtime-root'\)\.appendTo\('body'\)/);
  assert.match(runtimeSource, /destroyTeleportedStyle = teleportStyle\(\)\.destroy/);
  assert.match(runtimeSource, /window\.parent\.document\.querySelector/);
  assert.doesNotMatch(runtimeSource, /mutation\.target instanceof Element/);
  assert.match(runtimeSource, /mountCharInfoCardHosts\(sourceElement, projection\.cards, \{/);
  assert.doesNotMatch(runtimeRootSource, /\bv-html\b|char-info-runtime-text|char-info-runtime-source-hidden/);

  assert.match(nativeMountSource, /export const BLOCKED_NATIVE_SCOPE_SELECTOR/);
  assert.match(nativeMountSource, /\.abby-card-shell/);
  assert.match(nativeMountSource, /\[data-abby-foreign="1"\]/);
  assert.match(nativeMountSource, /createTreeWalker\(root, 4\)/);
  assert.match(nativeMountSource, /getDisplayLocatorCandidates\(root, card, body\)/);
  assert.match(nativeMountSource, /findCollapsedTextRange\(chunks, candidate\)/);
  assert.match(nativeMountSource, /range\.cloneContents\(\)\.querySelector\(BLOCKED_NATIVE_SCOPE_SELECTOR\)/);
  assert.match(nativeMountSource, /const originalContent = range\.extractContents\(\)/);
  assert.match(nativeMountSource, /host\.replaceWith\(originalContent\)/);
  assert.match(nativeMountSource, /formatAsDisplayedMessage\(markedMessage/);
  assert.doesNotMatch(
    nativeMountSource,
    /root\.replaceChildren\(|buildRawMessageWithCardSlots|injectCardHostsIntoDisplayedHtml|setChatMessages|setChatMessage/,
  );
});

test('runtime replaces an older loaded instance without refreshing native messages', async () => {
  const bootstrapSource = await readFile(
    new URL('../../src/char_info_viewer_runtime/runtimeEntry.ts', import.meta.url),
    'utf8',
  );
  assert.match(bootstrapSource, /activeRuntime\?\.stop\(\{ restoreNativeMessages: false \}\)/);
  assert.match(bootstrapSource, /host\.CHAR_INFO_VIEWER_RUNTIME = runtime/);
  assert.match(bootstrapSource, /delete host\.CHAR_INFO_VIEWER_RUNTIME/);
});

test('runtime mutation observer skips all mutation traversal until a card or speech block is mounted', () => {
  const observerCallback = runtimeSource.match(
    /mutationObserver = new window\.parent\.MutationObserver\(mutations => \{([\s\S]*?)\n {4}\}\);/u,
  )?.[1];

  assert.match(observerCallback ?? '', /^\s*if \(mountedMessages\.size === 0 && !speech\.size\) return;/u);
  assert.match(observerCallback ?? '', /target\.closest\('\[data-char-info-runtime-owned\]'\)/u);
  assert.match(
    observerCallback ?? '',
    /!mounted\.sourceElement\.isConnected \|\| mounted\.cardMounts\.some\(cardMount => !cardMount\.host\.isConnected\)/u,
  );
});

test('runtime guards observer remount loops while trusting SillyTavern lifecycle rerenders', () => {
  assert.match(runtimeSource, /const REMOUNT_LOOP_GUARD_MS = 3000/);
  assert.match(runtimeSource, /messageElement\.querySelector\('#curEditTextarea'\)/);
  assert.match(runtimeSource, /if \(!lifecycleDriven\) \{/);
  assert.match(runtimeSource, /previousAttempt\?\.signature === sourceSignature/);
  assert.match(runtimeSource, /now - previousAttempt\.attemptedAt < REMOUNT_LOOP_GUARD_MS/);
  assert.match(runtimeSource, /将在冷却后重试以避免渲染循环/);
  assert.match(runtimeSource, /else \{\s*remountAttempts\.delete\(messageId\);\s*\}/);
  assert.match(
    runtimeSource,
    /CHARACTER_MESSAGE_RENDERED[\s\S]*?enqueueMessage\(messageId, 'CHARACTER_MESSAGE_RENDERED', \{ lifecycleDriven: true \}\)/,
  );
});

test('runtime emits structured CharInfo mount diagnostics for race-condition reports', () => {
  assert.match(runtimeSource, /const MOUNT_LOG_PREFIX = '\[CharInfo Mount\]'/);
  assert.match(runtimeSource, /traceMount\('warn', messageId, 'HOST_DISCONNECTED'/);
  assert.match(runtimeSource, /traceMount\('warn', messageId, 'REMOUNT_LOOP_GUARD'/);
  assert.match(runtimeSource, /dirtyReasons = new Map<number, Set<string>>\(\)/);
  assert.match(nativeMountSource, /code: 'CARD_MOUNT_FAILED'/);
  assert.match(nativeMountSource, /code: 'MOUNT_SUCCESS'/);
});

test('runtime restores native message display only after a real script stop', () => {
  assert.match(runtimeSource, /stop\(options = \{\}\)/);
  assert.match(
    runtimeSource,
    /options\.restoreNativeMessages === false \? \[\] : Array\.from\(mountedMessages\.keys\(\)\)/,
  );
  assert.match(runtimeSource, /messageElement\.querySelector\('#curEditTextarea'\)/);
  assert.match(runtimeSource, /refreshOneMessage\(messageId, \$\(messageElement\)\)/);
  assert.match(runtimeSource, /destroyTeleportedStyle = null;\s*restoreNativeMessageDisplays\(mountedMessageIds\)/);
});
