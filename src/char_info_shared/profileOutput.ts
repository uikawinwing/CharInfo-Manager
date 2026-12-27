import JSON5 from 'json5';

import { managedFields, promotedFields, variableError, type CustomVariables } from './customVariables.ts';

// Only inspect the generated call after the profile JSON. Never evaluate worldbook code.
const profileWrite = /\bsetLocalVar\s*\(\s*`char_info\.profiles\[\$\{JSON\.stringify\(npcName\)\}\]`\s*,\s*\{/;
const migrationError = '检测到无法安全迁移的手写 EJS，请将动态逻辑移到管理区块外后再保存。';

// Split only at top-level commas. Keep strings, nested literals and generated arrow functions intact.
function outputFields(source: string): string[] {
  const fields: string[] = [];
  let field = '';
  let depth = 0;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '"' || char === "'" || char === '`') {
      const start = i;
      while (++i < source.length && source[i] !== char) {
        if (source[i] === '\\') i++;
      }
      field += source.slice(start, i + 1);
    } else if (source.startsWith('//', i) || source.startsWith('/*', i)) {
      const line = source[i + 1] === '/';
      const end = source.indexOf(line ? '\n' : '*/', i + 2);
      if (end < 0) throw new Error(migrationError);
      i = end + (line ? 0 : 1);
      field += ' ';
    } else if (!depth && (char === ',' || char === '}')) {
      if (field.trim()) fields.push(field.trim());
      if (char === '}') return fields;
      field = '';
    } else {
      if ('([{'.includes(char)) depth++;
      if (')]}'.includes(char)) depth--;
      field += char;
    }
  }
  throw new Error(migrationError);
}

export function readExtraOutputFields(code: string, profile: Record<string, unknown>): CustomVariables {
  const call = profileWrite.exec(code);
  const writes = code.match(/\bsetLocalVar\s*\(/g) ?? [];
  const knownWrites = code.match(/\bsetLocalVar\s*\(\s*['"`](?:char_info\.profiles\[|char_info\.visual\[|status\.external(?:Avatars|Galleries)\.partners\[)/g) ?? [];
  if (writes.length !== knownWrites.length || (code.match(/\bsetLocalVar\s*\(\s*['"`]char_info\.profiles\[/g)?.length ?? 0) > 1) {
    throw new Error(migrationError);
  }
  if (!call) {
    if (code.includes('char_info.profiles[')) throw new Error(migrationError);
    return {};
  }
  const extra: CustomVariables = {};
  for (const field of outputFields(code.slice(call.index + call[0].length))) {
    if (/^(?:schema_version|gallery|metadata|custom_variable_keys)\s*:/.test(field)) continue;
    if (/^aliases\s*:\s*profile\.aliases$/.test(field) && Array.isArray(profile.aliases)) continue;
    if (field === 'portrait_framing: profile.portraitFraming' && profile.portraitFraming) continue;
    if (field === 'custom_inkcolor: profile.inkColor' || field === 'flagStyle: profile.flagStyle' || field === 'emblem: profile.emblem') continue;
    if (field === '...Object.fromEntries(external)' || field === '...profile.customVariables') continue;
    if (/^\.\.\.\(profile\.(?:remoteGalleryUrl|galleryPackUrl|coverUrl|raceColor|tierColor|entranceQuote)\s*\?/.test(field)) continue;
    let item: CustomVariables;
    try {
      const ref = field.match(/^([\w$]+)\s*:\s*profile\.([\w$]+)$/);
      // eslint-disable-next-line import-x/no-named-as-default-member
      item = ref && Object.hasOwn(profile, ref[2]) ? { [ref[1]]: profile[ref[2]] } : JSON5.parse(`{${field}}`);
    } catch {
      throw new Error(migrationError);
    }
    for (const [key, value] of Object.entries(item)) {
      if (Object.hasOwn(promotedFields, key)) {
        if (Object.hasOwn(extra, key)) throw new Error(`手写字段“${key}”重复，已停止自动编辑。`);
        extra[key] = value;
        continue;
      }
      if (managedFields.includes(key)) throw new Error(`手写字段“${key}”与内置字段冲突，已停止自动编辑。`);
      const error = variableError(key, value);
      if (error) throw new Error(error);
      if (Object.hasOwn(extra, key)) throw new Error(`手写变量“${key}”重复，已停止自动编辑。`);
      extra[key] = value;
    }
  }
  return extra;
}
