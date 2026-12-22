// Keys are saved in creator profiles. Display names and artwork can change independently.
export type EmblemKind = 'nation' | 'organization';
export interface Emblem {
  id: string;
  name: string;
  motif: string;
  aliases?: string[];
  source?: 'adapted' | 'interpretation' | 'symbolic';
}
export const emblems: Record<EmblemKind, Emblem[]> = {
  nation: [
    { id: 'griffin', name: '奥古斯提姆帝国', motif: '双头狮鹫' },
    { id: 'hoof', name: '兽族联盟-卡拉什利亚斯', motif: '星穹下的巡天巨兽蹄印', aliases: ['兽族联盟', '卡拉什利亚斯'] },
    { id: 'wings', name: '翼民圣国梵尼亚', motif: '羽翼守护圣杯', aliases: ['翼民圣国', '梵尼亚'] },
    { id: 'tree', name: '精灵王庭', motif: '七芒星冠、凤凰与世界树', aliases: ['卢森提亚'] },
    { id: 'trident', name: '索伦蒂斯王国', motif: '人鱼姬与三叉戟' },
    { id: 'crown', name: '诺斯加德联盟', motif: '火焰铁冠与五颗宝石' },
    {
      id: 'orbits',
      name: '伯伦斯法环',
      motif: '三道半环环绕空心球',
      aliases: ['伯伦斯枢纽日冕院', '伯伦斯枢纽月帷院', '伯伦斯枢纽衔尾蛇院', '日冕院', '月帷院', '衔尾蛇院'],
    },
    { id: 'sun', name: '萨赫拉联邦', motif: '旗帜上的黄金太阳' },
    { id: 'gate', name: '瓦伦蒂亚公国', motif: '地城与重锤' },
    { id: 'chalice', name: '永夜盟约', motif: '黑棘缠绕红宝石圣杯' },
    { id: 'lantern', name: '亡灵帝国', motif: '燃烧蓝焰的提灯' },
    { id: 'bear', name: '天霜王国', motif: '雪熊图腾' },
    { id: 'salamander', name: '蝾螈王朝', motif: '蝾螈族头像' },
    { id: 'mouse', name: '鼠族王国', motif: '鼠族女王侧像' },
    { id: 'chain', name: '维斯格拉德公国', motif: '破碎王冠与铁链', source: 'adapted' },
    { id: 'amber', name: '诺德海姆公国', motif: '麦穗环绕金琥珀', source: 'adapted' },
    { id: 'wolf', name: '乌尔芬公国', motif: '银狼与铁杉树冠', source: 'adapted' },
    { id: 'anchor', name: '埃吉尔海德公国', motif: '船锚与双头鹰', source: 'adapted' },
    { id: 'dragon', name: '斯卡尔公国', motif: '闪电与龙翼', source: 'adapted' },
  ],
  organization: [
    { id: 'arm', name: '魔法协会', motif: '咒印之臂' },
    { id: 'tablet', name: '炼金公会', motif: '破碎的翠玉录' },
    { id: 'forge', name: '锻造协会', motif: '巨锤击锭' },
    { id: 'spirits', name: '圣灵教会', motif: '四主圣灵的愿火', source: 'interpretation' },
    { id: 'fox', name: '礼狐商盟', motif: '狐面与商秤', source: 'interpretation' },
    { id: 'radiance', name: '辉煌教会', motif: '羽光与圣辉', source: 'interpretation' },
    { id: 'fleet', name: '联合海防巡逻队', motif: '日轮海浪、飞龙帆与三叉戟帆' },
    { id: 'shield', name: '冒险者公会', motif: '交叉的剑与盾' },
    { id: 'lion', name: '金狮商会', motif: '咆哮的金狮' },
    { id: 'thorn', name: '苍棘之塔', motif: '荆棘花贯穿黑塔' },
    { id: 'mask', name: '暗影之手', motif: '面具与黑手匕首' },
    { id: 'shadow', name: '阴影势力', motif: '隐巷与暗月', source: 'symbolic' },
    { id: 'rift', name: '异界信徒', motif: '裂隙之眼', source: 'symbolic' },
    { id: 'snare', name: '捕奴队', motif: '锁环与捕网', source: 'symbolic' },
  ],
};

const traditional =
  '國奧靈聯薩諾亞倫獸約爾盧聖環維烏蠑銜險會學鍊煉鍛協禮輝隊獅陰勢異蒼軍遊敵諜緝屬訪討偽離職邏紐樞懸賞遺脫';
const simplified =
  '国奥灵联萨诺亚伦兽约尔卢圣环维乌蝾衔险会学炼炼锻协礼辉队狮阴势异苍军游敌谍缉属访讨伪离职逻纽枢悬赏遗脱';
function simplify(text: string) {
  return Array.from(text.normalize('NFKC'), c => simplified[traditional.indexOf(c)] ?? c)
    .join('')
    .replace(/[^\S\r\n]+/g, '');
}
const byId = new Map(
  Object.values(emblems)
    .flat()
    .map(e => [e.id, e]),
);
export function normalizeEmblem(value: unknown) {
  return typeof value === 'string' && (value === 'off' || byId.has(value)) ? value : undefined;
}

// Only catalogue words are patterns, never text supplied by a character or a chat.
function keywordMatcher(kind: EmblemKind) {
  const keywords = new Map(emblems[kind].flatMap(e => [e.name, ...(e.aliases ?? [])].map(name => [name, e] as const)));
  const words = [...keywords.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(words.join('|'), 'u');
  return (role: string) => {
    const word = role.match(pattern)?.[0];
    return word ? keywords.get(word) : undefined;
  };
}
const matchers = [keywordMatcher('organization'), keywordMatcher('nation')];
export function resolveEmblem(data: { 身份?: string | string[]; 职业?: string | string[]; emblem?: string }) {
  const id = normalizeEmblem(data.emblem);
  if (id) return byId.get(id);
  const roles = [data.身份, data.职业]
    .flat()
    .filter((v): v is string => typeof v === 'string')
    .flatMap(text => simplify(text).split(/[,、/;|·\n]/))
    .filter(
      role =>
        !/(^前|留学生|叛徒|逃犯|通缉|敌人|流亡|逃兵|游客|间谍|前任|冒充|委托人|客户|访客|叛逃|讨伐|家属|遗属|受害者|悬赏|离职|脱离|伪装|叛军)/.test(
          role,
        ),
    );
  for (const match of matchers)
    for (const role of roles) {
      const emblem = match(role);
      if (emblem) return emblem;
    }
}
