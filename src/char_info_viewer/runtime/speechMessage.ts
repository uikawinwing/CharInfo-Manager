import { resolveCharInfoSearchRange } from './charInfoMessage.ts';

export type SpeechBlock = {
  kind: 'say' | 'thought';
  name: string;
  mood: string;
  text: string;
  raw: string;
  annotations: string[];
  adjacent: boolean;
};

function rubyText(value: string): string {
  const text = value.trim();
  if (!/[<>]/.test(text)) return text;
  return /^<(b|strong)>([^<>]+)<\/\1>$/i.exec(text)?.[2].trim() ?? '';
}

// Scope comes from the stored message. Never infer a thought from punctuation or visible prose.
export function parseSpeech(source: string): SpeechBlock[] {
  const range = resolveCharInfoSearchRange(source);
  if (!range) return [];
  const body = source.slice(range.start, range.end);
  const blocks: SpeechBlock[] = [];
  const tokens =
    /```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`|<!--[\s\S]*?(?:-->|$)|<(char_info|thinking|pre|code|updatevariable|statuscurrentvariables)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)|<(\/)?(say|thought)\b([^<>]*)>/gi;
  let start = 0;
  let end = 0;
  let depth = 0;
  let previousEnd = -1;
  let opening: RegExpExecArray | undefined;
  for (const token of body.matchAll(tokens)) {
    if (token[0].startsWith('<!--')) continue;
    if (!token[3]) {
      opening = undefined;
      continue;
    }
    if (!token[2]) {
      opening = depth === 0 ? token : undefined;
      depth++;
      start = token.index;
      end = start + token[0].length;
      continue;
    }
    depth = Math.max(0, depth - 1);
    if (!opening || depth || token[4].trim() || opening[3] !== token[3]) {
      opening = undefined;
      continue;
    }
    const attrs = new Map<string, string>();
    const rest = opening[4].replace(/\s+(name|mood)\s*=\s*(?:"([^"<>\n]+)"|'([^'<>\n]+)')/g, (all, key, a, b) => {
      if (attrs.has(key)) return all;
      attrs.set(key, (a ?? b).trim());
      return '';
    });
    opening = undefined;
    const name = attrs.get('name');
    const inner = body.slice(end, token.index).replace(/<!--[\s\S]*?-->/g, '').trim();
    const annotations: string[] = [];
    // Match the native ruby structure without interpreting arbitrary model HTML.
    const text =
      token[3].toLowerCase() === 'say'
        ? inner.replace(
            /<ruby>((?:[^<]|<\/?(?:b|strong)>)+)<rt>((?:[^<]|<\/?(?:b|strong)>)+)<\/rt>\s*<\/ruby>/gi,
            (full, baseHtml: string, noteHtml: string) => {
              const base = rubyText(baseHtml);
              const note = rubyText(noteHtml);
              if (!base || !note) return full;
              annotations.push(note);
              return base + note;
            },
          )
        : inner;
    if (!name || !text || rest.trim() || /<\/?[a-z_]/i.test(text)) continue;
    const next = token.index + token[0].length;
    blocks.push({
      kind: token[3].toLowerCase() as SpeechBlock['kind'],
      name,
      mood: attrs.get('mood') ?? '',
      text,
      annotations,
      raw: body.slice(start, next),
      adjacent: previousEnd >= 0 && !body.slice(previousEnd, start).trim(),
    });
    previousEnd = next;
  }
  return blocks;
}
