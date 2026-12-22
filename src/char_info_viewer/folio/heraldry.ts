import { affiliation, personality } from './insignia';
import {
  ATTRIBUTE_KEYS,
  getAttributeRawValue,
  parseAttributeTotal,
} from '../services/attributeWarning';
import { resolveTheme } from '../services/themeService';
import type { CharacterData } from '../types';

// Only the central device depends on profession. An unfamiliar job keeps a neutral compass.
const devices = [
  ['hammer', /匠|锻造|鍛造|工[程匠]|机械|機械|smith|engineer/i, '鍛錘'],
  ['bow', /弓|猎|獵|游侠|遊俠|斥候|巡林|archer|ranger/i, '長弓'],
  ['lyre', /诗人|詩人|琴|乐师|樂師|歌|舞[姬者]|吟游|bard|singer/i, '豎琴'],
  ['lily', /牧师|牧師|神官|修女|祭司|医|醫|治[癒愈]|药师|藥師|priest|healer/i, '百合'],
  ['shield', /守[卫衛護护]|盾|卫士|衛士|护卫|護衛|guard|warden/i, '塔盾'],
  ['sword', /骑|騎|劍|剑|武士|战士|戰士|佣兵|傭兵|knight|warrior/i, '長劍'],
  ['book', /法师|法師|巫|魔[导導术術眼]|学者|學者|教授|学徒|學徒|术士|術士|mage|scholar/i, '魔典'],
] as const;
const frames = [
  ['dragon', /龙|龍|dragon/i, '龍翼'],
  ['thorn', /血族|血姬|亡灵|亡靈|不死|恶魔|惡魔|魔族|vampire/i, '棘翼'],
  ['fin', /人鱼|人魚|汐海|海妖|宁芙|寧芙|mermaid/i, '潮鰭'],
  ['bough', /精灵|精靈|妖精|兽|獸|植物|半人马|半人馬|elf/i, '鹿角'],
  ['iron', /矮人|地精|构装|構裝|巨人|泰坦|dwarf/i, '鍛環'],
  ['wing', /人类|人類|半身人|翼|天使|human/i, '羽翼'],
] as const;
const gems = ['#ff8467', '#6aefbf', '#ffc16a', '#79d8ff', '#df9fff'];

export function heraldry(data: CharacterData) {
  const theme = resolveTheme(data);
  const roles = [data.职业, data.身份].flat().filter(Boolean);
  const [device, , deviceName] = roles
    .map(role => devices.find(([, pattern]) => pattern.test(String(role))))
    .find(Boolean) ?? ['compass', null, '羅盤'];
  const [frame, , frameName] = frames.find(([, pattern]) => pattern.test(data.种族 ?? '')) ?? ['laurel', null, '月桂'];
  const scores = ATTRIBUTE_KEYS.map(key => parseAttributeTotal(getAttributeRawValue(data.属性, key)));
  const best = Math.max(...scores);
  const peaks = ATTRIBUTE_KEYS.filter((_, i) => best > 0 && scores[i] === best);
  const jewel = best > 0 ? gems[scores.indexOf(best)] : '#cce6f6';
  // Fixed variation in the engraved rim. No re-rolls when the user resizes or opens the card again.
  let seed = 0;
  for (const letter of (data.姓名 ?? '').trim()) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  return {
    device,
    faction: affiliation(data),
    personality: personality(data.性格),
    frame,
    theme,
    seed,
    peaks,
    label: `${frameName} · ${deviceName}`,
    colors: { '--metal': theme.raceHex, '--enamel': theme.tierHex, '--jewel': jewel },
  };
}
