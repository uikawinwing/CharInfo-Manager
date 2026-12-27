import type { CharacterProfile } from '../../char_info_shared/characterProfile';
import { readProfile } from './protocol';
import { listEntries, mergeEntry, readEntry } from './worldbookFile';

export type DiskFile = FileSystemFileHandle & {
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
};
export const pickJson = typeof window === 'undefined' ? undefined : (window as Window & {
  showOpenFilePicker?: (options: { types: { description: string; accept: Record<string, string[]> }[] }) => Promise<DiskFile[]>;
}).showOpenFilePicker?.bind(window);

export interface EditorFile {
  name: string;
  handle?: DiskFile;
  raw: string;
  data: Record<string, unknown>;
  entries?: { key: string; name: string }[];
  key?: string;
}

async function readText(file: File) {
  if (file.size > 32 * 1024 * 1024) throw new Error('文件超过 32 MiB，请先拆分世界书。');
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
}

export async function openJson(file: File, handle?: DiskFile): Promise<EditorFile> {
  const raw = await readText(file);
  let data;
  try { data = JSON.parse(raw.replace(/^\uFEFF/u, '')); }
  catch { throw new Error('无法解析 JSON，请检查文件格式。'); }
  if (data?.format === 'char-info-profile') {
    if (data.version !== 1) throw new Error('当前编辑器不支持该档案版本。');
    return { name: file.name, handle, data, raw };
  }
  return { name: file.name, handle, data, raw, entries: listEntries(data) };
}

export function fileProfile(source: EditorFile) {
  return source.entries ? readEntry(source.data, source.key!) : readProfile(source.data.profile);
}

// The JSON is already validated. Locate a value in the original string so that
// unrelated fields (including large integer IDs), escaping and spacing stay intact.
function replaceValue(raw: string, path: string[], replacement: string) {
  const tokens = raw.matchAll(/"(?:[^"\\]|\\.)*"|[^\s,:[\]{}"]+|[{}[\]]/gu);
  let start = -1, end = -1;
  function visit(depth: number, token = tokens.next().value) {
    if (!token) throw new Error('文件内容不完整。');
    const offset = token.index!;
    let last = offset + token[0].length;
    if (token[0] === '{' || token[0] === '[') {
      let i = 0;
      while (true) {
        const next = tokens.next().value;
        if (!next) throw new Error('文件内容不完整。');
        if (next[0] === '}' || next[0] === ']') { last = next.index! + 1; break; }
        const key = token[0] === '{' ? JSON.parse(next[0]) : String(i++);
        visit(depth >= 0 && path[depth] === key ? depth + 1 : -1, token[0] === '[' ? next : undefined);
      }
    }
    if (depth === path.length) {
      if (start !== -1) throw new Error('文件中有重复的目标字段，已停止保存。');
      start = offset;
      end = last;
    }
  }
  visit(0);
  if (start < 0) throw new Error('找不到要更新的字段。');
  return raw.slice(0, start) + replacement + raw.slice(end);
}

export function updatedFile(source: EditorFile, profile: CharacterProfile): EditorFile {
  if (!source.entries) {
    const raw = replaceValue(source.raw, ['profile'], JSON.stringify(profile, null, 2));
    return { ...source, raw, data: { ...source.data, profile } };
  }
  const key = source.key!;
  const data = mergeEntry(source.data, key, profile) as { entries: Record<string, { content: string }> };
  const raw = replaceValue(source.raw, ['entries', key, 'content'], JSON.stringify(data.entries[key].content));
  if (readEntry(data, key).characterName !== profile.characterName.trim()) throw new Error('生成的角色档案无法核对，未写入文件。');
  return { ...source, data, raw };
}

async function unchanged(source: EditorFile) {
  if (await readText(await source.handle!.getFile()) !== source.raw) {
    throw new Error('原文件已在其他地方修改，未覆盖。请先导出副本，再重新打开原文件。');
  }
}

export async function checkWritable(source: EditorFile) {
  if (await source.handle!.requestPermission({ mode: 'readwrite' }) !== 'granted') {
    throw new Error('未获得写入权限，请允许保存或导出副本。');
  }
  await unchanged(source);
}

export async function writeOriginal(source: EditorFile, next: EditorFile) {
  const handle = source.handle!;
  const stream = await handle.createWritable({ mode: 'exclusive' } as FileSystemCreateWritableOptions);
  try {
    await stream.write(next.raw);
    await unchanged(source);
    await stream.close();
  } catch (error) {
    await stream.abort().catch(() => {});
    throw error;
  }
  if (await readText(await handle.getFile()) !== next.raw) throw new Error('写入后核对失败，请保留副本并检查原文件。');
}
