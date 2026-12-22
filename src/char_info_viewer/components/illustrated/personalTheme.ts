import { normalizeCharacterNameForMatch } from '../../../char_info_shared/characterName.ts';

const personalThemes = new Map<string, 'iris' | 'anastasia' | 'venus' | 'seren' | 'lumi'>([
  ['艾璃丝赛瑞利亚', 'iris'],
  ['艾璃絲賽瑞利亞', 'iris'],
  ['安娜斯塔西娅佛罗伦丝瓦雷利乌斯', 'anastasia'],
  ['安娜斯塔西婭佛羅倫絲瓦雷利烏斯', 'anastasia'],
  ['维纳丝珀菈索伦蒂斯', 'venus'],
  ['維納絲珀菈索倫蒂斯', 'venus'],
  ['瑟涟赛瑞利亚', 'seren'],
  ['瑟漣賽瑞利亞', 'seren'],
  ['露弥', 'lumi'],
  ['露彌', 'lumi'],
] as const);

export function personalTheme(name: unknown) {
  if (typeof name !== 'string') return undefined;
  return personalThemes.get(normalizeCharacterNameForMatch(name));
}
