import rules from './rules.generated';
import type { CharacterData } from '../types';

// Small stitched silhouettes inspired by each faction's 标识. Dye and simplification are local artwork.
const flags: Record<string, [string, string]> = {
  帝国: ['#72364a', 'M0-11 8-3 0 11-8-3Z'],
  奥古斯提姆帝国: ['#9b1833', 'M0 12-4 5-11 0-14-9-5-3-8-10-3-11 0-6 3-11 8-10 5-3 14-9 11 0 4 5Z'],
  亡灵帝国: ['#175685', 'M-9-6 0-13 9-6ZM-8-4H-6V7H6V-4H8V10H-8ZM0 5Q-6 3 1-5Q7 4 0 5'],
  索伦蒂斯王国: ['#007493', 'M-2 12V2Q-11 2-10-10L-5-5H-7L-2-1V-8L0-13 2-8V-1L7-5H5L10-10Q11 2 2 2V12Z'],
  精灵王庭: ['#166453', 'M0-13 3-8 0-4-3-8ZM0-3 7-8 4-2 13-6 9 0 2 3 2 7 8 11H-8L-2 7-2 3-9 0-13-6-4-2-7-8Z'],
  诺斯加德联盟: ['#314f7a', 'M-10 4-13-9-5-2 0-12 5-2 13-9 10 4ZM-9 6H9V9H-9Z'],
  永夜盟约: ['#700e39', 'M-10-10H10Q10 0 2 2V7L8 10H-8L-2 7V2Q-10 0-10-10M0-8-3-4 0 0 3-4Z'],
  伯伦斯法环: ['#5e4297', 'M-6 0A6 6 0 1 1 6 0A6 6 0 1 1-6 0M-12 1Q-9-19 10-6Q-6-14-12 1M12-1Q9 19-10 6Q6 14 12-1'],
  翼民圣国梵尼亚: ['#456988', 'M-6-8H6L4-4 14-9 10-1 2 3V7L7 10H-7L-2 7V3L-10-1-14-9-4-4Z'],
  萨赫拉联邦: ['#296643', 'M0-14 3-6 10-10 6-3 14 0 6 3 10 10 3 6 0 14-3 6-10 10-6 3-14 0-6-3-10-10-3-6Z'],
  '兽族联盟-卡拉什利亚斯': ['#98402c', 'M-2-11Q-16-5-8 9L-1 6ZM2-11Q16-5 8 9L1 6Z'],
  瓦伦蒂亚公国: ['#674931', 'M-11-10H7L12-2H2V11H-2V-2H-11Z'],
};
const aliases: Record<string, string[]> = {
  精灵王庭: ['卢森提亚'],
  翼民圣国梵尼亚: ['翼民圣国', '梵尼亚'],
  '兽族联盟-卡拉什利亚斯': ['兽族联盟', '卡拉什利亚斯'],
};
const names = rules.factions
  .flatMap(f => [f.name, ...(aliases[f.name] ?? [])].map(name => ({ name, f })))
  .sort((a, b) => b.name.length - a.name.length);
function simplify(s: string) {
  return s.replace(
    /[國騎靈奧倫諾聯薩環獸亞約聖爾魯盧]/g,
    c => '国骑灵奥伦诺联萨环兽亚约圣尔鲁卢'['國騎靈奧倫諾聯薩環獸亞約聖爾魯盧'.indexOf(c)],
  );
}
export function affiliation(data: CharacterData) {
  const matches = new Map<string, string>();
  for (const role of simplify([data.身份, data.职业].flat().join(',')).split(/[,，、/；;|]/)) {
    const text = role.trim();
    if (/留学生|留學生|叛徒|逃犯|通缉|通緝|敌人|敵人|流亡|逃兵|游客|遊客|间谍|間諜|前任/.test(text)) continue;
    const match = names.find(({ name }) => text.startsWith(name));
    if (match) matches.set(match.f.name, match.f.symbol);
    else if (/^帝国(?:骑士|军|軍|贵族|貴族|卫|衛|近卫|近衛|官|将|將|法师|法師|兵|$)/.test(text))
      matches.set('帝国', '');
  }
  if (matches.size !== 1) return;
  const [[name, symbol]] = matches;
  const [color, path] = flags[name] ?? ['#394865', ''];
  return { name, symbol, color, path };
}
export function personality(value: CharacterData['性格']) {
  const code = String(value ?? '')
    .match(
      /^\s*(?:\[([A-Za-z]{10}-[A-Za-z]{2})\]|【([A-Za-z]{10}-[A-Za-z]{2})】|([A-Za-z]{10}-[A-Za-z]{2})(?![a-zA-Z]))/,
    )
    ?.slice(1)
    .find(Boolean);
  if (!code) return;
  const parts = code.replace('-', '').match(/../g)!;
  const traits = rules.axes.map(({ name, options }, i) => {
    const index = options.findIndex(o => o.code === parts[i]);
    return { name, index, ...options[index] };
  });
  if (traits.every(t => t.index >= 0)) return { code, traits };
}
