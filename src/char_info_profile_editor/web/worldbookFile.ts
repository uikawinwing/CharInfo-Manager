import {
  isWorldbookCharacterEntryName,
  parseWorldbookCharacterDisplayName,
} from '../../char_info_shared/characterEntryLibrary.ts';
import {
  createEmptyProfile,
  hasUnmanagedVisualEjs,
  inspectManagedBlock,
  type CharacterProfile,
} from '../../char_info_shared/characterProfile.ts';
import {
  inspectLegacyVisualProfile,
  upsertManagedEjsBlockWithLegacyMigration,
} from '../../char_info_shared/legacyVisualProfile.ts';

type JsonRecord = Record<string, unknown>;
type Entry = JsonRecord & { content: string };

function record(value: unknown): value is JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isEntry(value: unknown): value is Entry {
  return record(value) && typeof value.content === 'string';
}

function worldbook(data: unknown) {
  if (!record(data) || !(record(data.entries) || Array.isArray(data.entries))) {
    throw new Error('请选择包含 entries 的世界书 JSON 或编辑器导出的角色档案。');
  }
  return { root: data, entries: data.entries };
}

function selected(data: unknown, key: string) {
  const { root, entries } = worldbook(data);
  const entry: unknown = Object.hasOwn(entries, key) ? (entries as JsonRecord)[key] : null;
  if (!key || !isEntry(entry)) throw new Error('所选世界书条目不存在或没有正文。');
  return { root, entries, entry };
}

function staticText(value: unknown): string {
  return typeof value === 'string' && !/[\r\n]|<%|%>|\$\{|\{\{|\}\}/u.test(value) ? value.trim() : '';
}

function entryName(entry: Entry): string {
  const title = staticText(entry.name) || staticText(entry.comment);
  if (isWorldbookCharacterEntryName(title)) return parseWorldbookCharacterDisplayName(title);
  return staticText(entry.name) || (Array.isArray(entry.key) && staticText(entry.key[0])) || title;
}

// Use the actual entry key, never its display name, UID or position in a filtered list.
export function listEntries(data: unknown): { key: string; name: string }[] {
  const { entries } = worldbook(data);
  const options = Object.entries(entries).flatMap(([key, entry]) =>
    key && isEntry(entry)
      ? [{ key, name: staticText(entry.comment) || staticText(entry.name) || entryName(entry) || key }]
      : [],
  );
  if (!options.length) throw new Error('世界书中没有可编辑的条目。');
  return options;
}

type Field = 'characterName' | 'sex' | 'race' | 'author' | 'version';
const fields = new Map<string, Field>([
  ['姓名', 'characterName'],
  ['name', 'characterName'],
  ['性别', 'sex'],
  ['sex', 'sex'],
  ['gender', 'sex'],
  ['种族', 'race'],
  ['race', 'race'],
  ['作者', 'author'],
  ['author', 'author'],
  ['版本', 'version'],
  ['version', 'version'],
]);

// Read only simple top-level scalars from the source. Never evaluate script or prompt templates.
function staticProfile(entry: Entry): CharacterProfile {
  const values: Partial<Record<Field, string>> = {};
  let insideEjs = false;
  for (const line of entry.content.replace(/^\uFEFF/u, '').split(/\r?\n/u)) {
    if (insideEjs || line.includes('<%')) {
      insideEjs = line.lastIndexOf('<%') > line.lastIndexOf('%>') || !line.includes('%>');
      continue;
    }
    const match = line.match(/^([^\s:#：][^:：]*?)[：:][ \t]*(.*?)\s*$/u);
    if (!match) continue;
    const field = fields.get(match[1].trim().toLowerCase());
    if (!field || /^[>|[\]{&*!]/u.test(match[2])) continue;
    const text = staticText(match[2].replace(/^(['"])(.*)\1$/u, '$2'));
    if (text) values[field] ??= text;
  }
  const { characterName, ...metadata } = values;
  const result = createEmptyProfile(characterName || entryName(entry));
  if (staticText(entry.creator)) metadata.author = staticText(entry.creator);
  if (staticText(entry.character_version)) metadata.version = staticText(entry.character_version);
  if (Object.keys(metadata).length) result.metadata = metadata;
  return result;
}

export function readEntry(data: unknown, key: string): CharacterProfile {
  const { entry } = selected(data, key);
  const managed = inspectManagedBlock(entry.content);
  if (managed.state === 'valid') return managed.profile;
  if (managed.state !== 'absent') throw new Error(managed.reason);
  const legacy = inspectLegacyVisualProfile(entry.content);
  if (legacy.state === 'importable') return legacy.profile;
  if (legacy.state === 'unsupported') throw new Error(legacy.reason);
  if (hasUnmanagedVisualEjs(entry.content)) throw new Error('检测到无法安全更新的旧版角色视觉 EJS，请先检查原稿。');
  return staticProfile(entry);
}

export function mergeEntry(data: unknown, key: string, value: CharacterProfile): unknown {
  const { root, entries, entry } = selected(data, key);
  const updated = { ...entry, content: upsertManagedEjsBlockWithLegacyMigration(entry.content, value) };
  if (!Array.isArray(entries)) return { ...root, entries: { ...entries, [key]: updated } };
  const copy = entries.slice();
  copy[Number(key)] = updated;
  return { ...root, entries: copy };
}
