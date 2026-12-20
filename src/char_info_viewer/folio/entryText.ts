// Capture short worldbook references, leaving calculations, nested brackets and Markdown links alone.
export function splitReferences(text: string) {
  return text.split(/(?<!\[)(\[\p{L}[\p{L}\p{N} ·:：._-]{0,29}\])(?!\]|\()/gu);
}

// In the worldbook shorthand the action is spent in addition to the resources.
export function skillCostText(raw: string) {
  if (!raw) return '';
  if (/^(无|無|0)$/.test(raw)) return '无消耗';
  const action = raw.match(/^(攻[击擊]|[动動]作)\s*[:：]\s*(.+)$/u);
  if (action) {
    const [, kind, rest] = action;
    const explicit = rest.match(/^(\d+)\s*次?((?:\s*\/\s*[HMS]P\s*[:：]\s*\d+)*)$/i);
    if (explicit) {
      const resources = Array.from(explicit[2].matchAll(/([HMS]P)\s*[:：]\s*(\d+)/gi), m => `${m[2]} ${m[1]}`);
      return [`消耗 ${explicit[1]} 次${kind}`, ...resources].join(' + ');
    }
    if (/^\d+(?:\.\d+)?\s*[HMS]P(?:\s*(?:与|與|和|[+＋/])\s*\d+(?:\.\d+)?\s*[HMS]P)*$/i.test(rest)) {
      return `消耗 1 次${kind} + ${rest.replace(/\s*(?:与|與|和|[+＋])\s*/gu, ' + ')}`;
    }
  }
  return `消耗 ${raw}`;
}
