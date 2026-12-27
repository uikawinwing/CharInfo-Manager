export type CustomVariables = Record<string, unknown>;

export const promotedFields = { aliases: 'aliases', emblem: 'emblem', flagStyle: 'flagStyle', custom_inkcolor: 'inkColor' };

// These fields belong to the viewer and must also disappear when cleared in the editor.
export const managedFields = [
  'schema_version', 'custom_variable_keys', ...Object.keys(promotedFields), 'gallery', 'gallery_pack_url', 'cover_url', 'url',
  'custom_racecolor', 'custom_tiercolor', '登场台词', 'metadata', 'portrait_framing',
];
const unsafeKeys = new Set(['__proto__', 'prototype', 'constructor']);

function validValue(value: unknown): boolean {
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return !/<%|%>/.test(value);
  if (Array.isArray(value)) return value.every(validValue);
  return typeof value === 'object' && Object.entries(value).every(([key, item]) =>
    !unsafeKeys.has(key) && validValue(key) && validValue(item),
  );
}

export function variableError(name: string, value: unknown): string {
  if (!name || name !== name.trim() || /[.[\]]|\p{Cc}/u.test(name) || !validValue(name)) {
    return '请填写单个变量名，不能包含路径、控制字符或 EJS 分隔符。';
  }
  if (unsafeKeys.has(name) || managedFields.includes(name)) return `“${name}”是保留字段，请换一个名称。`;
  if (!validValue(value)) return `“${name}”包含无效数据、危险键名或 EJS 分隔符。`;
  return '';
}

export function validateVariables(values: unknown): string[] {
  if (values === undefined) return [];
  if (!values || typeof values !== 'object' || Array.isArray(values)) return ['自定义变量必须是 JSON 对象。'];
  return Object.entries(values).map(([name, value]) => variableError(name, value)).filter(Boolean);
}

export type VariableRow = { name: string; type: 'text' | 'number' | 'boolean' | 'json'; raw: string };

export function variableRows(values: CustomVariables = {}): VariableRow[] {
  return Object.entries(values).map(([name, value]) => ({
    name,
    type: typeof value === 'string' ? 'text' : typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'number' : 'json',
    raw: typeof value === 'string' ? value : JSON.stringify(value, null, 2),
  }));
}

export function parseVariableRows(rows: VariableRow[]) {
  const values: CustomVariables = {};
  const errors = rows.map(({ name, type, raw }) => {
    const key = name.trim();
    if (Object.hasOwn(values, key)) return `“${key}”重复了，请使用不同的变量名。`;
    let value: unknown = raw;
    if (type === 'number') {
      if (!raw.trim() || !Number.isFinite(Number(raw))) return '请填写有效数字。';
      value = Number(raw);
    } else if (type === 'boolean') {
      value = raw === 'true';
    } else if (type === 'json') {
      try {
        value = JSON.parse(raw);
      } catch {
        return 'JSON 格式有误，请检查引号、逗号和括号。';
      }
    }
    const error = variableError(key, value);
    if (!error) values[key] = value;
    return error;
  });
  return { values, errors };
}
