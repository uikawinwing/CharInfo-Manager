import { normalizeFlagStyle } from '../char_info_shared/flagStyles.ts';
import { normalizeEmblem } from '../char_info_shared/emblems.ts';
import { readPortraitFraming } from '../char_info_shared/portraitFraming.ts';
import {
  buildManagedEjsBlock,
  canPromoteField,
  createEmptyProfile,
  inspectManagedBlock,
  normalizeProfile,
  validateProfile,
  type CharacterProfileMetadata,
  type CharacterProfile,
} from '../char_info_shared/characterProfile';

import { matchCharacterProfile } from '../char_info_shared/characterName.ts';
import { upsertManagedEjsBlockWithLegacyMigration } from '../char_info_shared/legacyVisualProfile';

export const FLASH_PROFILE_ENTRY_PREFIX = '[DLC][角色]';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function readAvatarUrl(chatVariables: Record<string, unknown>, characterName: string): string {
  const status = isRecord(chatVariables.status) ? chatVariables.status : null;
  const externalAvatars = status && isRecord(status.externalAvatars) ? status.externalAvatars : null;
  const partners = externalAvatars && isRecord(externalAvatars.partners) ? externalAvatars.partners : null;
  const avatar = partners && isRecord(partners[characterName]) ? partners[characterName] : null;
  return readString(avatar?.url);
}

export function readFlashProfileFromChatVariables(
  characterName: string,
  chatVariables: unknown,
): CharacterProfile | null {
  const name = characterName.trim();
  if (!name || !isRecord(chatVariables)) return null;

  const charInfo = isRecord(chatVariables.char_info) ? chatVariables.char_info : null;
  const profiles = charInfo && isRecord(charInfo.profiles) ? charInfo.profiles : null;
  const match = matchCharacterProfile(name, profiles);
  if (match.kind === 'ambiguous') return null;
  const stored = match.kind === 'matched' && isRecord(match.profile) ? match.profile : null;
  const profileName = match.kind === 'matched' ? match.key : name;
  const statData = isRecord(chatVariables.stat_data) ? chatVariables.stat_data : null;
  const relationships = statData && isRecord(statData.关系列表) ? statData.关系列表 : null;
  const relationship = relationships && isRecord(relationships[name]) ? relationships[name] : null;
  if (!stored && !relationship) return null;

  const gallery = Array.isArray(stored?.gallery)
    ? stored.gallery.flatMap((value, index) => {
        if (!isRecord(value)) return [];
        const sources = Array.isArray(value.sources)
          ? value.sources.filter((source): source is string => typeof source === 'string')
          : typeof value.url === 'string'
            ? [value.url]
            : [];
        return [
          {
            title: readString(value.title) || (index === 0 ? '主立绘' : `备用立绘 ${index + 1}`),
            sources,
            ...(readString(value.thumbnail) ? { thumbnail: readString(value.thumbnail) } : {}),
            ...(value.viewer_visible === false ? { viewerVisible: false } : {}),
          },
        ];
      })
    : [];

  const storedMetadata = isRecord(stored?.metadata) ? (stored.metadata as CharacterProfileMetadata) : undefined;
  const relationshipSex = readString(relationship?.性别);
  const relationshipRace = readString(relationship?.种族);
  const metadata = {
    ...(storedMetadata ?? {}),
    ...(!readString(storedMetadata?.sex) && relationshipSex ? { sex: relationshipSex } : {}),
    ...(!readString(storedMetadata?.race) && relationshipRace ? { race: relationshipRace } : {}),
  };

  const ownedKeys = Array.isArray(stored?.custom_variable_keys) ? stored.custom_variable_keys : [];
  const aliases = Array.isArray(stored?.aliases) && stored.aliases.every(item => typeof item === 'string')
    ? stored.aliases : undefined;
  const customVariables = Object.fromEntries(ownedKeys.flatMap(key =>
    stored && typeof key === 'string' && Object.hasOwn(stored, key) && !canPromoteField(key, stored[key]) ? [[key, stored[key]]] : [],
  ));
  const profile = normalizeProfile({
    ...(ownedKeys.length ? { customVariables } : {}),
    characterName: profileName,
    ...(aliases ? { aliases } : {}),
    avatarUrl: readAvatarUrl(chatVariables, name) || readAvatarUrl(chatVariables, profileName),
    coverUrl: readString(stored?.cover_url),
    portraitFraming: readPortraitFraming(stored?.portrait_framing),
    raceColor: readString(stored?.custom_racecolor),
    tierColor: readString(stored?.custom_tiercolor),
    inkColor: readString(stored?.custom_inkcolor),
    emblem: normalizeEmblem(stored?.emblem),
    flagStyle: normalizeFlagStyle(stored?.flagStyle),
    entranceQuote: readString(stored?.['登场台词']),
    ...(readString(stored?.gallery_pack_url) ? { remoteGalleryUrl: readString(stored?.gallery_pack_url) } : {}),
    gallery,
    ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
  });

  if (profile.gallery.length === 0 && !profile.remoteGalleryUrl) {
    profile.gallery = createEmptyProfile(name).gallery;
  }
  return profile;
}

export function flashEntryName(characterName: string): string {
  const name = characterName.trim();
  return `${FLASH_PROFILE_ENTRY_PREFIX}[${name}]${name}角色档案`;
}

export function buildFlashWorldbookEntry(profile: CharacterProfile) {
  const normalized = normalizeProfile(profile);
  const errors = validateProfile(normalized);
  if (errors.length > 0) throw new Error(errors[0]);

  return {
    name: flashEntryName(normalized.characterName),
    enabled: true,
    strategy: { type: 'constant' as const },
    position: { type: 'after_character_definition' as const, order: 601 },
    recursion: { prevent_incoming: true, prevent_outgoing: true, delay_until: null },
    content: buildManagedEjsBlock(normalized),
  };
}

export async function saveFlashProfileToCurrentChatWorldbook(
  profile: CharacterProfile,
  originalVariables: CharacterProfile['customVariables'] = {},
  originalAliases: string[] = [],
  originalPortraitFraming = '{}',
): Promise<{ worldbookName: string; entryUid: number; created: boolean; profile: CharacterProfile }> {
  const normalized = normalizeProfile(profile);
  const entryInput = buildFlashWorldbookEntry(normalized);
  const legacyEntryName = `[CharInfo][视觉] ${normalized.characterName}`;
  const worldbookName = getChatWorldbookName('current') ?? (await getOrCreateChatWorldbook('current'));
  const existingEntries = await getWorldbook(worldbookName);
  const existingMatches = existingEntries.filter(entry => entry.name === entryInput.name || entry.name === legacyEntryName);
  if (existingMatches.length > 1) {
    throw new Error(`当前聊天世界书里存在多个“${entryInput.name}”条目，请先保留一份再保存。`);
  }

  const existing = existingMatches[0] ?? null;
  if (existing) {
    await updateWorldbookWith(
      worldbookName,
      entries => entries.map(entry => {
        if (entry.uid !== existing.uid) return entry;
        const inspection = inspectManagedBlock(entry.content);
        const saved = inspection.state === 'valid' ? inspection.profile.customVariables : undefined;
        const variables = { ...saved };
        const draft = normalized.customVariables ?? {};
        for (const key of new Set([...Object.keys(originalVariables), ...Object.keys(draft)])) {
          const unchanged = JSON.stringify(originalVariables[key]) === JSON.stringify(draft[key]);
          // An unchanged chat copy must never resurrect keys removed in the worldbook.
          if (unchanged && inspection.state === 'valid') continue;
          if (Object.hasOwn(draft, key)) variables[key] = draft[key];
          else delete variables[key];
        }
        const next = inspection.state === 'valid' && (saved || normalized.customVariables)
          ? { ...normalized, customVariables: variables }
          : normalized;
        const keepAliases = inspection.state === 'valid' && JSON.stringify(normalized.aliases ?? []) === JSON.stringify(originalAliases);
        const keepFraming = inspection.state === 'valid' && JSON.stringify(normalized.portraitFraming ?? {}) === originalPortraitFraming;
        const merged = {
          ...next,
          ...(keepAliases ? { aliases: inspection.profile.aliases } : {}),
          ...(keepFraming ? { portraitFraming: inspection.profile.portraitFraming } : {}),
        };
        return { ...entry, name: entryInput.name, content: upsertManagedEjsBlockWithLegacyMigration(entry.content, merged) };
      }),
      { render: 'immediate' },
    );
  } else {
    await createWorldbookEntries(worldbookName, [entryInput], { render: 'immediate' });
  }

  const verifiedEntries = await getWorldbook(worldbookName);
  const verified = verifiedEntries.find(entry => existing ? entry.uid === existing.uid : entry.name === entryInput.name);
  if (!verified) throw new Error('视觉条目保存后无法从当前聊天世界书读回。');

  const inspection = inspectManagedBlock(verified.content);
  if (inspection.state !== 'valid' || inspection.profile.characterName !== normalized.characterName) {
    throw new Error('视觉条目保存后的 CharInfo EJS 读回验证失败。');
  }

  return { worldbookName, entryUid: verified.uid, created: !existing, profile: inspection.profile };
}
