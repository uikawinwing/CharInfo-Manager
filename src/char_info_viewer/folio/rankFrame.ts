import { flagStyles, type FlagStyle } from '../../char_info_shared/flagStyles';
import standard from './standard.svg?raw';
import pennant from './pennant.svg?raw';

// The same dyes bind the frame, embroidered flags and registration ink together.
const finishes = [
  // cloth, shadow, thread, lettering, rank title
  ['#727575', '#525859', '#b3b5b0', '#eeeae2', '普通'],
  ['#416d59', '#244d3c', '#a6b08b', '#f0ead4', '中坚'],
  ['#30577d', '#1d3c59', '#a5b2b3', '#f6eedc', '精英'],
  ['#67485c', '#463141', '#bc9d79', '#fae8cb', '史诗'],
  ['#79363e', '#57242d', '#c3a16c', '#f8e6c3', '传说'],
  ['#273549', '#182537', '#bda273', '#f3e3be', '神话'],
  ['#786038', '#534127', '#d9c092', '#fff6d9', '神祇'],
] as const;
export function frameFor(tier: number) {
  const rank = Number.isInteger(tier) && tier >= 1 && tier <= 7 ? tier : 1;
  const [dye, shade, thread, light, title] = finishes[rank - 1];
  return { rank, title, style: { '--dye': dye, '--shade': shade, '--thread': thread, '--glint': light } };
}
// The lower edge and the woven device occupy only the hem, below live values.
const hems = {
  wing: ['L104 138 56 111 8 138', 'M28 94L50 99 43 104ZM84 94L62 99 69 104ZM56 91L60 97 56 103 52 97Z'],
  bough: [
    'Q95 100 56 145Q17 100 8 112',
    'M56 124Q40 108 56 92Q72 108 56 124M49 114Q32 114 32 101Q45 101 49 114M63 114Q80 114 80 101Q67 101 63 114',
  ],
  fin: ['L104 140Q79 104 56 123Q33 104 8 140', 'M17 107Q36 89 56 104T95 101Q80 121 56 110T17 107'],
  iron: ['V121L85 136H27L8 121', 'M24 105H39L56 122 73 105H88L56 131ZM44 103L56 95 68 103 56 114Z'],
  dragon: ['L104 138 80 117 56 146 32 117 8 138', 'M24 97L56 114 88 97 56 132ZM42 94L56 99 70 94 56 109Z'],
  thorn: [
    'L104 144Q88 97 56 139Q24 97 8 144',
    'M56 91Q77 116 56 116Q35 116 56 91ZM25 96L44 105 41 112ZM87 96L68 105 71 112Z',
  ],
  laurel: ['Q56 164 8 112', 'M27 111H85L56 120Z'],
};
export function flagFor(rank: number, race: keyof typeof hems, nightRaceColor?: string, style?: FlagStyle) {
  const { hem, device } = style ? flagStyles[style] : { hem: hems[race][0], device: hems[race][1] };
  const [dye, shade, thread, light] = nightRaceColor
    ? [finishes[rank - 1][1], '', `color-mix(in srgb, ${nightRaceColor} 25%, #f4d59a)`, '']
    : rank === 7
      ? ['#fffdf5', '#e6ddc8', '#947539', '#876c39']
      : finishes[rank - 1];
  const svg = (nightRaceColor ? standard : pennant)
    .replace('HEM', hem)
    .replace('DEVICE', device)
    .replace(
      '<defs>',
      `<style>svg{--dye:${dye};--shade:${shade};--thread:${thread};--light:${light}}.seam{opacity:${nightRaceColor || rank === 1 ? 0 : 1}}</style><defs>`,
    );
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
