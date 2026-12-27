import { normalizeFlagStyle, type FlagStyle } from './flagStyles.ts';
import { normalizeEmblem } from './emblems.ts';
import { readExtraOutputFields } from './profileOutput.ts';
import { managedFields, promotedFields, validateVariables, type CustomVariables } from './customVariables.ts';

import { isSupportedRemoteImageUrl, isSupportedRemoteMediaUrl } from './remoteMediaUrl.ts';
import { matchCharacterProfile } from './characterName.ts';
import { readPortraitFraming, type PortraitFraming } from './portraitFraming.ts';

export interface GalleryImage {
  title: string;
  sources: string[];
  thumbnail?: string;
  viewerVisible?: boolean;
}

export interface CharacterStorySection {
  title: string;
  content: string;
}

export interface CharacterProfileMetadata {
  author?: string;
  version?: string;
  author_note?: string;
  sex?: string;
  race?: string;
  story_sections?: CharacterStorySection[];
}

/**
 * 角色展示档案。Metadata 是可选附加资料；通过 validateProfile 的有效档案必须提供
 * 至少一个角色卡可用图片来源（本地 gallery 或 remoteGalleryUrl）。
 */
export interface CharacterProfile {
  customVariables?: CustomVariables;
  characterName: string;
  aliases?: string[];
  avatarUrl: string;
  coverUrl: string;
  raceColor: string;
  tierColor: string;
  inkColor?: string;
  emblem?: string;
  flagStyle?: FlagStyle;
  entranceQuote: string;
  gallery: GalleryImage[];
  portraitFraming?: PortraitFraming;
  remoteGalleryUrl?: string;
  metadata?: CharacterProfileMetadata;
}

type StoredGalleryImage = {
  title?: unknown;
  sources?: unknown;
  url?: unknown;
  thumbnail?: unknown;
  viewerVisible?: unknown;
  viewer_visible?: unknown;
};

type StoredCharacterProfile = Omit<
  CharacterProfile,
  'gallery' | 'metadata' | 'coverUrl' | 'remoteGalleryUrl'
> & {
  coverUrl?: unknown;
  remoteGalleryUrl?: unknown;
  /** v2 managed blocks created before the terminology refactor used this source-only property name. */
  galleryPackUrl?: unknown;
  gallery: StoredGalleryImage[];
  metadata?: unknown;
};

export type ManagedBlockInspection =
  | { state: 'absent' }
  | { state: 'valid'; profile: CharacterProfile; start: number; end: number }
  | { state: 'malformed'; reason: string; newerVersion?: number }
  | { state: 'multiple'; reason: string };

export const DEFAULT_RACE_COLOR = '#A9DBC3';
export const DEFAULT_TIER_COLOR = '#B7D9E8';
export const CHAR_INFO_PROFILE_SCHEMA_VERSION = 3;
export const PROFILE_FORMAT_RANGE = `v1–v${CHAR_INFO_PROFILE_SCHEMA_VERSION}`;
export const MANAGED_BLOCK_START = `<%# char-info-ejs-builder:start:v${CHAR_INFO_PROFILE_SCHEMA_VERSION} %>`;
export const MANAGED_BLOCK_END = `<%# char-info-ejs-builder:end:v${CHAR_INFO_PROFILE_SCHEMA_VERSION} %>`;

export class NewerProfileError extends Error {
  readonly version: number;

  constructor(version: number) {
    super(`检测到更高版本的角色档案 v${version}，当前支持 ${PROFILE_FORMAT_RANGE}。已暂停写入，请更新 CharInfo Manager。`);
    this.version = version;
  }
}

export function newerProfileVersion(profile: unknown): number | undefined {
  if (!profile || typeof profile !== 'object' || !('schema_version' in profile)) return;
  const raw = profile.schema_version;
  if (typeof raw !== 'string' && typeof raw !== 'number') return;
  const version = Number(raw);
  return Number.isSafeInteger(version) && version > CHAR_INFO_PROFILE_SCHEMA_VERSION ? version : undefined;
}

export const STATUS_GALLERY_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.apng', '.webp', '.avif'] as const;

export interface StatusGalleryImage {
  title: string;
  url: string;
}

export function isStatusGalleryImageUrl(value: string): boolean {
  try {
    const pathname = new URL(value).pathname.toLowerCase();
    return STATUS_GALLERY_IMAGE_EXTENSIONS.some(extension => pathname.endsWith(extension));
  } catch {
    return false;
  }
}

export function buildStatusGalleryImages(gallery: readonly GalleryImage[]): StatusGalleryImage[] {
  return gallery.flatMap(image => {
    const url =
      image.sources.find(isStatusGalleryImageUrl) ??
      (image.thumbnail && isStatusGalleryImageUrl(image.thumbnail) ? image.thumbnail : '');
    return url ? [{ title: image.title, url }] : [];
  });
}

export function countUnsupportedStatusGalleryItems(gallery: readonly GalleryImage[]): number {
  return gallery.length - buildStatusGalleryImages(gallery).length;
}

export function hasStatusPortrait(variables: Record<string, unknown>, name: string): boolean {
  const record = (value: unknown): Record<string, unknown> =>
    value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const status = record(variables.status);
  const avatars = record(record(status.externalAvatars).partners);
  const galleries = record(record(status.externalGalleries).partners);
  const match = matchCharacterProfile(name, record(record(variables.char_info).profiles));
  const profileName = match.kind === 'matched' ? match.key : name;
  const avatarKey = Object.hasOwn(avatars, name) ? name : profileName;
  const galleryKey = Object.hasOwn(galleries, name) ? name : profileName;
  const avatar = Object.hasOwn(avatars, avatarKey) ? record(avatars[avatarKey]).url : undefined;
  const images = Object.hasOwn(galleries, galleryKey) ? record(galleries[galleryKey]).images : undefined;
  if (typeof avatar === 'string' && /^https?:\/\//i.test(avatar.trim()) && URL.canParse(avatar)) return true;
  return Array.isArray(images) && images.some(image => {
    const url = record(image).url;
    return typeof url === 'string' && isSupportedRemoteImageUrl(url);
  });
}

const LEGACY_MANAGED_BLOCK_START = '<%# char-info-ejs-builder:start:v1 %>';
const LEGACY_DATA_MARKER_PREFIX = '<%# char-info-ejs-builder:data:v1:';
const HEX_PATTERN = /^#[0-9A-F]{6}$/;
const MAX_CHARACTER_NAME_LENGTH = 80;
const RESERVED_CHARACTER_NAMES = new Set(['__proto__', 'prototype', 'constructor']);

function hasControlCharacter(value: string): boolean {
  return Array.from(value).some(character => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 0x1f || codePoint === 0x7f;
  });
}

function hasEjsDelimiter(value: string): boolean {
  return value.includes('<%') || value.includes('%>');
}

function validateEjsSafeText(errors: string[], label: string, value: string): void {
  if (hasEjsDelimiter(value)) {
    errors.push(`${label}不能包含 <% 或 %> EJS 模板分隔符。`);
  }
}

function normalizeOptionalText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return normalized || undefined;
}

export function normalizeProfileMetadata(value: unknown): CharacterProfileMetadata | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const author = normalizeOptionalText(raw.author);
  const version = normalizeOptionalText(raw.version);
  const authorNote = normalizeOptionalText(raw.author_note);
  const sex = normalizeOptionalText(raw.sex);
  const race = normalizeOptionalText(raw.race);
  const storySections = Array.isArray(raw.story_sections)
    ? raw.story_sections.reduce<CharacterStorySection[]>((sections, section) => {
        if (!section || typeof section !== 'object' || Array.isArray(section)) return sections;
        const record = section as Record<string, unknown>;
        const title = normalizeOptionalText(record.title);
        const content = normalizeOptionalText(record.content);
        if (!title || !content) return sections;
        sections.push({ title, content });
        return sections;
      }, [])
    : [];

  if (!author && !version && !authorNote && !sex && !race && storySections.length === 0) return undefined;
  return {
    ...(author ? { author } : {}),
    ...(version ? { version } : {}),
    ...(authorNote ? { author_note: authorNote } : {}),
    ...(sex ? { sex } : {}),
    ...(race ? { race } : {}),
    ...(storySections.length > 0 ? { story_sections: storySections } : {}),
  };
}

export function validateProfileMetadata(metadata?: CharacterProfileMetadata): string[] {
  if (!metadata) return [];
  const errors: string[] = [];
  if (metadata.author) validateEjsSafeText(errors, '作者', metadata.author);
  if (metadata.version) validateEjsSafeText(errors, '版本标记', metadata.version);
  if (metadata.author_note) validateEjsSafeText(errors, '作者说明', metadata.author_note);
  if (metadata.sex) validateEjsSafeText(errors, '性别', metadata.sex);
  if (metadata.race) validateEjsSafeText(errors, '种族', metadata.race);
  metadata.story_sections?.forEach((section, index) => {
    validateEjsSafeText(errors, `第 ${index + 1} 个故事栏目的标题`, section.title);
    validateEjsSafeText(errors, `第 ${index + 1} 个故事栏目的内容`, section.content);
  });
  return errors;
}

export function createEmptyProfile(characterName = ''): CharacterProfile {
  return {
    characterName,
    avatarUrl: '',
    coverUrl: '',
    raceColor: '',
    tierColor: '',
    entranceQuote: '',
    gallery: [{ title: '主立绘', sources: [''] }],
  };
}

export function isHttpsUrl(value: string): boolean {
  if (!value.trim()) return false;
  try {
    return new URL(value.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeHex(value: string): string {
  const normalized = value.trim().toUpperCase();
  return normalized.startsWith('#') ? normalized : `#${normalized}`;
}

export function validateProfile(profile: CharacterProfile, options: { pendingRemoteUpload?: boolean } = {}): string[] {
  const errors = validateVariables(profile.customVariables);
  const characterName = profile.characterName.trim();
  if (!characterName) errors.push('角色姓名不能为空。');
  if (characterName.length > MAX_CHARACTER_NAME_LENGTH) {
    errors.push(`角色姓名不能超过 ${MAX_CHARACTER_NAME_LENGTH} 个字符。`);
  }
  if (hasControlCharacter(characterName)) {
    errors.push('角色姓名不能包含换行、制表符或其他控制字符。');
  }
  if (RESERVED_CHARACTER_NAMES.has(characterName)) {
    errors.push(`角色姓名“${characterName}”属于系统保留名称，请更换。`);
  }
  validateEjsSafeText(errors, '角色姓名', profile.characterName);
  for (const alias of profile.aliases ?? []) {
    if (alias.length > MAX_CHARACTER_NAME_LENGTH || hasControlCharacter(alias) || RESERVED_CHARACTER_NAMES.has(alias)) {
      errors.push('角色别名不能超过 80 个字符，也不能使用控制字符或系统保留名称。');
    }
    validateEjsSafeText(errors, '角色别名', alias);
  }
  validateEjsSafeText(errors, '头像 URL', profile.avatarUrl);
  validateEjsSafeText(errors, '封面 URL', profile.coverUrl);
  validateEjsSafeText(errors, '登场台词', profile.entranceQuote);
  if (profile.remoteGalleryUrl) validateEjsSafeText(errors, '远程图库 URL', profile.remoteGalleryUrl);
  if (profile.avatarUrl.trim() && !isHttpsUrl(profile.avatarUrl)) errors.push('头像必须使用有效的 HTTPS URL。');
  if (profile.coverUrl.trim() && !isHttpsUrl(profile.coverUrl)) errors.push('角色库封面必须使用有效的 HTTPS URL。');
  if (profile.remoteGalleryUrl?.trim() && !isHttpsUrl(profile.remoteGalleryUrl)) {
    errors.push('远程图库必须使用有效的 HTTPS URL。');
  }
  const hasRemoteGallery =
    options.pendingRemoteUpload || (!!profile.remoteGalleryUrl?.trim() && isHttpsUrl(profile.remoteGalleryUrl));
  if (profile.avatarUrl.trim() && isHttpsUrl(profile.avatarUrl) && !isSupportedRemoteImageUrl(profile.avatarUrl)) {
    errors.push('头像只支持 PNG / JPG / JPEG / GIF / APNG / WebP / AVIF 图片直链。');
  }
  if (profile.coverUrl.trim() && isHttpsUrl(profile.coverUrl) && !isSupportedRemoteImageUrl(profile.coverUrl)) {
    errors.push('角色库封面只支持 PNG / JPG / JPEG / GIF / APNG / WebP / AVIF 图片直链。');
  }
  if (profile.raceColor.trim() && !HEX_PATTERN.test(normalizeHex(profile.raceColor))) {
    errors.push('种族颜色必须使用 #RRGGBB 格式。');
  }
  if (profile.inkColor?.trim() && !HEX_PATTERN.test(normalizeHex(profile.inkColor))) {
    errors.push('文字色调必须使用 #RRGGBB 格式。');
  }
  if (profile.tierColor.trim() && !HEX_PATTERN.test(normalizeHex(profile.tierColor))) {
    errors.push('阶层颜色必须使用 #RRGGBB 格式。');
  }
  if (!hasRemoteGallery && profile.gallery.length === 0) errors.push('至少需要一张主立绘。');
  if (!hasRemoteGallery && profile.gallery.length > 0 && !profile.gallery.some(image => image.viewerVisible !== false)) {
    errors.push('至少需要一张用于角色卡的主立绘。');
  }

  profile.gallery.forEach((image, index) => {
    validateEjsSafeText(errors, `第 ${index + 1} 张立绘标题`, image.title);
    const sources = readGallerySources(image);
    if (sources.length === 0) {
      if (!hasRemoteGallery) errors.push(`第 ${index + 1} 张立绘至少需要一个有效的 HTTPS URL。`);
      return;
    }
    sources.forEach((source, sourceIndex) => {
      validateEjsSafeText(errors, `第 ${index + 1} 张立绘的第 ${sourceIndex + 1} 个 URL`, source);
      if (!isHttpsUrl(source)) {
        errors.push(`第 ${index + 1} 张立绘的第 ${sourceIndex + 1} 个 URL 必须使用有效的 HTTPS URL。`);
      } else if (!isSupportedRemoteMediaUrl(source)) {
        errors.push(
          `第 ${index + 1} 张立绘的第 ${sourceIndex + 1} 个 URL 只支持 PNG / JPG / JPEG / GIF / APNG / WebP / AVIF / MP4 / WebM 直链。`,
        );
      }
    });
    if (image.thumbnail?.trim()) {
      validateEjsSafeText(errors, `第 ${index + 1} 张立绘缩略图 URL`, image.thumbnail);
      if (!isHttpsUrl(image.thumbnail) || !isSupportedRemoteImageUrl(image.thumbnail)) {
        errors.push(`第 ${index + 1} 张立绘缩略图必须使用受支持的 HTTPS 图片直链。`);
      }
    }
  });
  errors.push(...validateProfileMetadata(profile.metadata));
  return errors;
}

function readGallerySources(image: StoredGalleryImage): string[] {
  const candidates = Array.isArray(image.sources) ? image.sources : [image.url];
  return candidates.reduce<string[]>((sources, candidate) => {
    if (typeof candidate !== 'string') return sources;
    const source = candidate.trim();
    if (source && !sources.includes(source)) sources.push(source);
    return sources;
  }, []);
}

export function normalizeProfile(
  profile: CharacterProfile | StoredCharacterProfile,
): CharacterProfile {
  const legacyGalleryPackUrl =
    'galleryPackUrl' in profile && typeof profile.galleryPackUrl === 'string' ? profile.galleryPackUrl.trim() : '';
  const remoteGalleryUrl =
    typeof profile.remoteGalleryUrl === 'string' ? profile.remoteGalleryUrl.trim() : legacyGalleryPackUrl;
  const portraitFraming = readPortraitFraming(profile.portraitFraming);
  // The remote gallery is resolved separately, so only a local-only profile has a complete source list here.
  if (portraitFraming && !remoteGalleryUrl) {
    const sources = new Set(profile.gallery.map(image => readGallerySources(image)[0]));
    for (const url of Object.keys(portraitFraming)) {
      if (!sources.has(url)) delete portraitFraming[url];
    }
  }
  const metadata = normalizeProfileMetadata(profile.metadata);
  const emblem = normalizeEmblem(profile.emblem);
  const flagStyle = normalizeFlagStyle(profile.flagStyle);
  if (profile.aliases !== undefined && (!Array.isArray(profile.aliases) || profile.aliases.some(alias => typeof alias !== 'string'))) {
    throw new Error('角色别名必须是文字列表。');
  }
  const aliases = [...new Set((profile.aliases ?? []).map(alias => alias.trim()).filter(alias => alias && alias !== profile.characterName.trim()))];
  return {
    ...(profile.customVariables !== undefined ? { customVariables: profile.customVariables } : {}),
    ...(emblem ? { emblem } : {}),
    ...(flagStyle ? { flagStyle } : {}),
    characterName: profile.characterName.trim(),
    ...(aliases.length ? { aliases } : {}),
    avatarUrl: profile.avatarUrl.trim(),
    coverUrl: typeof profile.coverUrl === 'string' ? profile.coverUrl.trim() : '',
    raceColor: profile.raceColor.trim() ? normalizeHex(profile.raceColor) : '',
    ...(typeof profile.inkColor === 'string' && profile.inkColor.trim() ? { inkColor: normalizeHex(profile.inkColor) } : {}),
    tierColor: profile.tierColor.trim() ? normalizeHex(profile.tierColor) : '',
    entranceQuote: profile.entranceQuote.trim(),
    gallery: profile.gallery.map((image, index) => ({
      title:
        (typeof image.title === 'string' ? image.title.trim() : '') ||
        (index === 0 ? '主立绘' : `备用立绘 ${index + 1}`),
      sources: readGallerySources(image),
      ...(typeof image.thumbnail === 'string' && image.thumbnail.trim() ? { thumbnail: image.thumbnail.trim() } : {}),
      ...(image.viewerVisible === false || ('viewer_visible' in image && image.viewer_visible === false)
        ? { viewerVisible: false }
        : {}),
    })),
    ...(remoteGalleryUrl ? { remoteGalleryUrl } : {}),
    ...(portraitFraming && Object.keys(portraitFraming).length ? { portraitFraming } : {}),
    ...(metadata ? { metadata } : {}),
  };
}

function decodeLegacyProfile(value: string): StoredCharacterProfile {
  const base64 = value
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as StoredCharacterProfile;
}

export function canPromoteField(key: string, value: unknown): boolean {
  switch (key) {
    case 'aliases': return Array.isArray(value) && value.every(alias => typeof alias === 'string');
    case 'emblem': return !!normalizeEmblem(value);
    case 'flagStyle': return !!normalizeFlagStyle(value);
    case 'custom_inkcolor': return typeof value === 'string' && HEX_PATTERN.test(normalizeHex(value));
    default: return false;
  }
}

function extractJsonProfile(block: string): StoredCharacterProfile {
  const assignments = [...block.matchAll(/^[ \t]*const profile =/gm)];
  if (assignments.length !== 1) {
    throw new Error('管理区块必须包含且只包含一份 profile 配置。');
  }
  let cursor = assignments[0].index + assignments[0][0].length;
  while (cursor < block.length && /\s/.test(block[cursor])) cursor += 1;
  if (block[cursor] !== '{') {
    throw new Error('profile 必须是 JSON 对象。');
  }

  const objectStart = cursor;
  let depth = 0;
  let inString = false;
  let escaped = false;
  let objectEnd = -1;

  for (; cursor < block.length; cursor += 1) {
    const character = block[cursor];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === '\\') {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }

    if (character === '"') {
      inString = true;
    } else if (character === '{') {
      depth += 1;
    } else if (character === '}') {
      depth -= 1;
      if (depth === 0) {
        objectEnd = cursor + 1;
        break;
      }
    }
  }

  if (objectEnd === -1 || inString || depth !== 0) {
    throw new Error('profile JSON 对象没有正确闭合。');
  }

  cursor = objectEnd;
  while (cursor < block.length && /\s/.test(block[cursor])) cursor += 1;
  if (block[cursor] !== ';') {
    throw new Error('profile 配置末尾缺少分号。');
  }

  const raw = JSON.parse(block.slice(objectStart, objectEnd));
  const output = readExtraOutputFields(block.slice(cursor + 1), raw);
  for (const [key, value] of Object.entries(output)) {
    raw.customVariables ??= {};
    if (Object.hasOwn(raw.customVariables, key) && JSON.stringify(raw.customVariables[key]) !== JSON.stringify(value)) {
      throw new Error(`手写变量“${key}”与档案配置冲突，已停止自动编辑。`);
    }
    raw.customVariables[key] = value;
  }
  // These keys were available to creators before the corresponding editor controls existed.
  for (const [key, field] of Object.entries(promotedFields)) {
    if (!raw.customVariables || !Object.hasOwn(raw.customVariables, key)) continue;
    const value = raw.customVariables[key];
    if (!canPromoteField(key, value) || (raw[field] !== undefined && JSON.stringify(raw[field]) !== JSON.stringify(value))) {
      throw new Error(`自定义变量 ${key} 无法安全转为内置字段，请先检查格式或改名。`);
    }
    raw[field] = value;
    delete raw.customVariables[key];
  }
  const error = validateVariables(raw.customVariables)[0];
  if (error) throw new Error(error);
  return raw as StoredCharacterProfile;
}

export function inspectManagedBlock(content: string): ManagedBlockInspection {
  const starts = content.match(/<%# char-info-ejs-builder:start:v\d+ %>/g) ?? [];
  const ends = content.match(/<%# char-info-ejs-builder:end:v\d+ %>/g) ?? [];
  const startCount = starts.length;
  const endCount = ends.length;
  if (startCount === 0 && endCount === 0) return { state: 'absent' };
  if (startCount !== 1 || endCount !== 1) {
    return {
      state: startCount > 1 || endCount > 1 ? 'multiple' : 'malformed',
      reason:
        startCount > 1 || endCount > 1
          ? '检测到多个自动生成区块，已停止自动编辑。'
          : '自动生成区块的开始或结束标记缺失，已停止自动编辑。',
    };
  }

  const startMarker = starts[0];
  const endMarker = ends[0];
  if (startMarker.replace(':start:', ':end:') !== endMarker) {
    return { state: 'malformed', reason: '自动生成区块的版本标记不匹配，已停止自动编辑。' };
  }
  const version = Number(startMarker.match(/:v(\d+)/)?.[1]);
  if (version > CHAR_INFO_PROFILE_SCHEMA_VERSION && Number.isSafeInteger(version)) {
    return { state: 'malformed', newerVersion: version, reason: new NewerProfileError(version).message };
  }
  if (!Number.isSafeInteger(version) || version < 1 || !startMarker.endsWith(`:v${version} %>`)) {
    return { state: 'malformed', reason: '档案版本标记无效，已停止自动编辑。' };
  }
  const start = content.indexOf(startMarker);
  const endMarkerStart = content.indexOf(endMarker);
  if (endMarkerStart < start) {
    return { state: 'malformed', reason: '自动生成区块的标记顺序错误，已停止自动编辑。' };
  }

  const end = endMarkerStart + endMarker.length;
  const block = content.slice(start, end);

  try {
    let rawProfile: StoredCharacterProfile;
    if (startMarker !== LEGACY_MANAGED_BLOCK_START) {
      rawProfile = extractJsonProfile(block);
    } else {
      const dataPattern = new RegExp(
        `${LEGACY_DATA_MARKER_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([A-Za-z0-9_-]+)\\s*%>`,
      );
      const dataMatch = block.match(dataPattern);
      if (!dataMatch) {
        return { state: 'malformed', reason: '旧版自动生成区块缺少可编辑资料，已停止自动编辑。' };
      }
      rawProfile = decodeLegacyProfile(dataMatch[1]);
    }

    // Older authors sometimes added their fields directly to the readable profile object.
    const known = new Set([...Object.keys(createEmptyProfile()), 'metadata', 'remoteGalleryUrl', 'galleryPackUrl', 'portraitFraming', 'customVariables', 'aliases', 'emblem', 'flagStyle', 'inkColor']);
    const extras = Object.entries(rawProfile).filter(([key]) => !known.has(key));
    if (extras.length) {
      const variables = rawProfile.customVariables ?? {};
      if (extras.some(([key, value]) => Object.hasOwn(variables, key) && JSON.stringify(variables[key]) !== JSON.stringify(value))) throw new Error('自定义变量与旧字段重复，已停止自动编辑。');
      rawProfile.customVariables = { ...Object.fromEntries(extras), ...variables };
    }
    const profile = normalizeProfile(rawProfile);
    const errors = validateProfile(profile);
    if (errors.length > 0) {
      return { state: 'malformed', reason: `自动生成区块内的资料无效：${errors[0]}` };
    }
    return { state: 'valid', profile, start, end };
  } catch (error) {
    return {
      state: 'malformed',
      reason: `无法读取自动生成区块：${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

export function hasUnmanagedVisualEjs(content: string): boolean {
  if (inspectManagedBlock(content).state !== 'absent') return false;
  return (
    content.includes('char_info.profiles') ||
    content.includes('char_info_visuals') ||
    content.includes('char_info.visual') ||
    content.includes('status.externalGalleries.partners')
  );
}

export function extractManagedEjsBlock(content: string): { profile: CharacterProfile; code: string } {
  const inspection = inspectManagedBlock(content);
  if (inspection.state !== 'valid') {
    throw new Error(
      inspection.state === 'absent'
        ? '当前条目没有 CharInfo 受管理 EJS。'
        : inspection.state === 'malformed' || inspection.state === 'multiple'
          ? inspection.reason
          : '无法读取 CharInfo 受管理 EJS。',
    );
  }

  return {
    profile: inspection.profile,
    code: content.slice(inspection.start, inspection.end),
  };
}

export function buildManagedEjsBlock(input: CharacterProfile): string {
  const profile = normalizeProfile(input);
  const errors = validateProfile(profile);
  if (errors.length > 0) throw new Error(errors[0]);

  const lines = [MANAGED_BLOCK_START, '<%_', '{'];
  const profileLines = JSON.stringify(profile, null, 2).split('\n');
  lines.push(`  const profile = ${profileLines[0]}`);
  profileLines.slice(1).forEach((line, index, remainingLines) => {
    lines.push(`  ${line}${index === remainingLines.length - 1 ? ';' : ''}`);
  });
  lines.push('', '  const npcName = profile.characterName;', '');
  lines.push(`  const statusGalleryExtensions = ${JSON.stringify(STATUS_GALLERY_IMAGE_EXTENSIONS)};`);
  lines.push('  const statusGalleryImages = profile.gallery.flatMap(image => {');
  lines.push('    const candidates = [...image.sources, ...(image.thumbnail ? [image.thumbnail] : [])];');
  lines.push('    const url = candidates.find(value => {');
  lines.push('      try {');
  lines.push('        const pathname = new URL(value).pathname.toLowerCase();');
  lines.push('        return statusGalleryExtensions.some(extension => pathname.endsWith(extension));');
  lines.push('      } catch {');
  lines.push('        return false;');
  lines.push('      }');
  lines.push("    }) ?? '';");
  lines.push('    return url ? [{ title: image.title, url }] : [];');
  lines.push('  });', '');
  lines.push('  const previous = getLocalVar(`char_info.profiles[${JSON.stringify(npcName)}]`) ?? {};');
  lines.push(`  if (!(Number(previous.schema_version) > ${CHAR_INFO_PROFILE_SCHEMA_VERSION})) {`);
  const writeStart = lines.length;
  lines.push(`  const owned = new Set(${JSON.stringify(managedFields)});`);
  lines.push('  if (Array.isArray(previous.custom_variable_keys)) previous.custom_variable_keys.forEach(key => owned.add(key));');
  lines.push('  const external = Object.entries(typeof previous === "object" && !Array.isArray(previous) ? previous : {}).filter(([key]) => !owned.has(key));');
  lines.push('  setLocalVar(`char_info.profiles[${JSON.stringify(npcName)}]`, {');
  lines.push('    ...Object.fromEntries(external),');
  lines.push('    ...profile.customVariables,');
  lines.push('    custom_variable_keys: Object.keys(profile.customVariables ?? {}),');
  lines.push(`    schema_version: ${CHAR_INFO_PROFILE_SCHEMA_VERSION},`);
  if (profile.aliases?.length) lines.push('    aliases: profile.aliases,');
  lines.push('    ...(profile.remoteGalleryUrl ? { gallery_pack_url: profile.remoteGalleryUrl } : {}),');
  if (profile.portraitFraming) lines.push('    portrait_framing: profile.portraitFraming,');
  lines.push('    ...(profile.coverUrl ? { cover_url: profile.coverUrl } : {}),');
  lines.push('    ...(profile.raceColor ? { custom_racecolor: profile.raceColor } : {}),');
  if (profile.inkColor) lines.push('    custom_inkcolor: profile.inkColor,');
  if (profile.flagStyle) lines.push('    flagStyle: profile.flagStyle,');
  if (profile.emblem) lines.push('    emblem: profile.emblem,');
  lines.push('    ...(profile.tierColor ? { custom_tiercolor: profile.tierColor } : {}),');
  lines.push("    ...(profile.entranceQuote ? { '登场台词': profile.entranceQuote } : {}),");
  lines.push(
    '    gallery: profile.gallery.map(image => ({ title: image.title, sources: image.sources, ...(image.thumbnail ? { thumbnail: image.thumbnail } : {}), ...(image.viewerVisible === false ? { viewer_visible: false } : {}) })),',
  );
  if (profile.metadata) {
    lines.push('    metadata: profile.metadata,');
  }
  lines.push('  });', '');

  lines.push('  if (profile.avatarUrl) {');
  lines.push('    setLocalVar(');
  lines.push('      `status.externalAvatars.partners[${JSON.stringify(npcName)}].url`,');
  lines.push('      profile.avatarUrl,');
  lines.push('    );');
  lines.push('  }');
  lines.push('');
  lines.push('  setLocalVar(');
  lines.push('    `status.externalGalleries.partners[${JSON.stringify(npcName)}].images`,');
  lines.push('    statusGalleryImages,');
  lines.push('  );');

  for (let i = writeStart; i < lines.length; i++) {
    if (lines[i]) lines[i] = `  ${lines[i]}`;
  }
  lines.push('  }', '}');
  lines.push('_%>');
  lines.push(MANAGED_BLOCK_END);

  return lines.join('\n');
}

function detectLineEnding(content: string): '\r\n' | '\n' {
  return content.includes('\r\n') ? '\r\n' : '\n';
}

function insertAfterDecorators(content: string, block: string, newline: string): string {
  const bom = content.startsWith('\uFEFF') ? '\uFEFF' : '';
  const source = bom ? content.slice(1) : content;
  if (!source) return `${bom}${block}`;

  const lines = source.split(/\r?\n/);
  let decoratorCount = 0;
  while (decoratorCount < lines.length && /^@@\S/.test(lines[decoratorCount])) {
    decoratorCount += 1;
  }

  if (decoratorCount === 0) return `${bom}${block}${newline}${source}`;

  const decorators = lines.slice(0, decoratorCount).join(newline);
  const remainder = lines.slice(decoratorCount).join(newline);
  return `${bom}${decorators}${newline}${block}${remainder ? `${newline}${remainder}` : ''}`;
}

export function upsertManagedEjsBlock(content: string, profile: CharacterProfile): string {
  const inspection = inspectManagedBlock(content);
  if (inspection.state === 'malformed' || inspection.state === 'multiple') {
    if (inspection.state === 'malformed' && inspection.newerVersion) throw new NewerProfileError(inspection.newerVersion);
    throw new Error(inspection.reason);
  }
  if (inspection.state === 'absent' && hasUnmanagedVisualEjs(content)) {
    throw new Error('检测到未标记的旧版角色视觉 EJS。为避免重复写入，请先手动移除旧区块。');
  }

  const newline = detectLineEnding(content);
  const next = inspection.state === 'valid' && profile.customVariables === undefined && inspection.profile.customVariables
    ? { ...profile, customVariables: inspection.profile.customVariables }
    : profile;
  const block = buildManagedEjsBlock(next).replace(/\n/g, newline);
  if (inspection.state === 'valid') {
    return `${content.slice(0, inspection.start)}${block}${content.slice(inspection.end)}`;
  }
  return insertAfterDecorators(content, block, newline);
}
