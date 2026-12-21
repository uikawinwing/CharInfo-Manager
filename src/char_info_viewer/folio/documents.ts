import { resolveTheme } from '../services/themeService';
import type { CharacterData } from '../types';
import rules from './rules.generated';
import { affiliation } from './insignia';

export const formats = { auto: '自動', guild: '冒險者公會', arcane: '魔法協會', army: '帝國軍籍', classic: '職業紋章' };
export type Format = keyof typeof formats;
const titles = {
  guild: '冒险者公会 · 登记证',
  arcane: '魔法协会 · 会员名录',
  army: '帝国军务 ／ 军籍档案',
  classic: '职业档案',
};
const collective = new Set(['异界信徒', '阴影势力', '捕奴队']);
const traditional = '險會學鍊煉鍛協聖靈禮輝聯隊獅陰勢異蒼騎國軍衛師團員長劍註冊傭';
const simplified = '险会学炼炼锻协圣灵礼辉联队狮阴势异苍骑国军卫师团员长剑注册佣';
export function documentFor(data: CharacterData, requested: Format = 'auto') {
  if (data.生命层级 != null && resolveTheme(data).tier === 1) return { kind: 'register' as const, title: '人物登记簿' };
  const roles = [data.身份, data.职业]
    .flat()
    .join(',')
    .replace(/./gu, c => (traditional.includes(c) ? simplified[traditional.indexOf(c)] : c))
    .split(/[,，、/；;|]/)
    .map(s => s.trim())
    .filter(
      s =>
        !/(叛徒|通缉|通緝|敌人|敵人|逃兵|间谍|間諜|冒充|前任|委托人|客户|訪客|访客|留学生|叛逃|討伐|讨伐|家属|家屬|遗属|遺屬|受害者|悬赏|懸賞)/.test(
          s,
        ),
    );
  const orgs = rules.organizations.filter(name => roles.some(r => r.startsWith(name)));
  const faction = affiliation(data);
  const military = roles.some(r =>
    /^(奥古斯提姆|奧古斯提姆)?帝国(皇家|近卫|边防|邊防)?(骑士|军|士兵|卫兵|卫队|将军|將軍|步兵|海军)/.test(r),
  );
  const org = orgs.length === 1 ? orgs[0] : undefined;
  let automatic: Exclude<Format, 'auto'> | 'register' = 'register';
  if (military && !orgs.length) automatic = 'army';
  if (!military && org === '冒险者公会') automatic = 'guild';
  if (!military && org === '魔法协会') automatic = 'arcane';
  const kind = requested === 'auto' ? automatic : requested;
  if (kind !== 'register') return { kind, title: titles[kind] };
  if (org && !military && !collective.has(org)) return { kind, title: org + ' · 成员登记簿' };
  return { kind, title: faction ? faction.name + ' · 人物档案' : '人物登记簿' };
}
