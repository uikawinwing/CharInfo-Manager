import type { CharacterData } from '@/char_info_viewer/types';
import type { IllustratedV2Theme } from '@/char_info_viewer/components/illustrated/dx/IllustratedV2Sheet.vue';

/**
 * DX Lab fixture。
 *
 * 使用正式的 `CharacterData` 形状，由 `buildCharacterViewModel` / attribute 解析
 * 走真实链路 —— Lab 不发明自己的业务 model，也不复制 renderer。
 */
export type DxLabFixture = {
  id: string;
  name: string;
  /**
   * Lab 预览立绘来源，按顺序 fallback。
   *
   * 正常设计预览优先使用真实外链；最后一个 data URI 只负责断网 / 图床失败时
   * 兜底，避免 QA 测试图反过来成为人类和 LLM 默认看到的“角色立绘”。
   */
  portraitSources: readonly string[];
  /**
   * Lab-only visual config。
   *
   * 它的唯一作用是让**正式**的 `resolveCharacterVisualPreview` 识别出这是 viewer image
   * profile，从而由正规链路打上 specialNpc brand。这里使用与正常设计预览相同的
   * 真实 HTTPS 图片；Lab host 会把 embedded data URI 追加为 source fallback，
   * 因此完全断网时仍可启动和渲染。
   *
   * 不要在这里放宽产品的 URL policy，也不要把 data: 塞进正式 resolver。
   */
  visualConfig?: Record<string, unknown>;
  data: CharacterData;
};

const OFFLINE_PORTRAIT_FALLBACK =
  'data:image/png;base64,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';

const sirenGallery =
  'https://raw.githubusercontent.com/uikawinwing/5.0_kingdom_replace/main/website/assets/characters/siren.webp';
const lumiGallery =
  'https://raw.githubusercontent.com/uikawinwing/5.0_kingdom_replace/main/website/assets/backgrounds/lumi.webp';
export const dxLabFixtures: DxLabFixture[] = [
  {
    id: 'iris-full',
    name: '艾璃丝（完整 specialNpc）',
    portraitSources: ['https://files.catbox.moe/wa4anv.png', OFFLINE_PORTRAIT_FALLBACK],
    // 让正式 preview resolver 判定为 viewer image profile。
    // 远程图库暂不可用时，保留已有立绘。
    visualConfig: {
      schema_version: 2,
      gallery_pack_url:
        'https://imgbed-staging.uika.cc.cd/api/public/album-gallery/ed606ab8-774d-48d1-bafe-5d42be026186',
      // Lab 示例台词，沿用正式角色档案的显示与展开路径。
      登场台词: '抓紧咯——飞高高！我带你去看看，天穹上面都藏着什么！',
      gallery: [{ sources: ['https://files.catbox.moe/wa4anv.png'] }],
    },
    data: {
      姓名: '艾璃丝·赛瑞利亚',
      生命层级: '第五层级',
      等级: 17,
      种族: '汐海妖精',
      身份: ['天穹维护者'],
      职业: ['梦境编织'],
      性格: '清脆活跃，语速快得像连珠炮。只遵循“好玩”和“妈妈喜欢”两个原则，是一个纯真、热情又危险的孩子王。',
      喜爱: '糖果、彩色泡泡、极速飞行、会发出奇怪声音的机器，以及把稀有材料拼成谁也看不懂的新玩具。',
      外貌特质: '娇小身躯，半透明碧蓝触须如双马尾垂落，金色眼睛总在寻找下一件有趣的事。',
      衣物装饰: '纯白连衣短裙配轻纱裙摆，随身带着一把远比她本人高大的秘银扳手。',
      背景故事:
        '她因瑟涟的庇护从源种恶梦中存活，也因此把守护母亲与赛瑞利亚视作最自然、最重要的事情。比普通妖精多了一份责任感，却仍凭直觉判断世界；她会修好天穹，也会在后台布置等待客人踩中的整蛊陷阱。',
      属性: {
        力量: 7,
        敏捷: 16,
        体质: 8,
        智力: 15,
        精神: 14,
      },
      资源: { HP: 12600, SP: 34000, MP: 52000 },
      技能: [
        {
          名称: '咕噜咕噜梦泡',
          品质: '史诗',
          类型: '主动',
          标签: '[梦境][控制][范围]',
          效果: {
            梦泡剧场: '编织出漂浮的彩色梦泡，将触碰者拉入规则完全由艾璃丝决定的儿童游戏。',
          },
        },
        {
          名称: '大水母修补时间',
          品质: '史诗',
          类型: '主动',
          标签: '[天穹][修复][飞行]',
          效果: {
            玩具工程: '挥舞秘银扳手修补魔力回路，并将多余能量拼成会唱歌、喷泡泡的临时机关。',
          },
        },
        {
          名称: '抓紧咯——飞高高！',
          品质: '优良',
          类型: '主动',
          标签: '[飞行][机动]',
          效果: {
            极速巡航: '沿天穹回路高速移动。她通常会忘记同行者并没有妖精一样结实。',
          },
        },
      ],
      装备: [
        {
          名称: '巨型秘银扳手“咔哒”',
          品质: '史诗',
          类型: '法杖/工具',
          标签: '[法杖][工具][玩具]',
          描述: '能够直接拧动天穹魔力节点。艾璃丝坚持认为它只是“大一点点”的积木工具。',
        },
        {
          名称: '泡泡零件袋',
          品质: '稀有',
          类型: '工具袋',
          标签: '[零件][玩具]',
          描述: '装满会发光的螺帽、贝壳按钮和彩色软管；每次打开时，里面的排列都与上次不同。',
        },
      ],
      背包: [
        {
          名称: '梦游背包',
          分类: '杂物',
          内容: [
            { 名称: '彩虹硬糖', 数量: 7, 品质: '普通' },
            { 名称: '会抗议的粉色贝壳', 数量: 1, 品质: '稀有' },
            { 名称: '梦泡贴纸', 数量: 12, 品质: '普通' },
            { 名称: '积木式机关', 数量: 1, 品质: '稀有' },
          ],
        },
      ],
      登神长阶: {
        权能: [
          {
            名称: '梦境编织',
            效果: '她能把梦的规则编入现实，让天穹化为承载居民安眠与希望的巨大水母。对艾璃丝而言，这仍是一场必须认真完成的游戏。',
          },
        ],
      },
    } as unknown as CharacterData,
  },
  {
    id: 'anastasia-full',
    name: '安娜斯塔西娅（当前 preview）',
    portraitSources: ['https://files.catbox.moe/z46evh.mp4', OFFLINE_PORTRAIT_FALLBACK],
    visualConfig: {
      schema_version: 2,
      gallery_pack_url:
        'https://imgbed-staging.uika.cc.cd/api/public/album-gallery/f136aea8-8378-4421-971f-b06cae2670b3',
      登场台词: '抓紧舵轮！这种风速刚好够冲破浪尖——杰克，右舷报点！',
      gallery: [{ sources: ['https://files.catbox.moe/z46evh.mp4'] }],
    },
    data: {
      姓名: '安娜斯塔西娅·佛罗伦丝·瓦雷利乌斯',
      生命层级: '第三层级',
      等级: 12,
      种族: '浅海人鱼',
      身份: ['海军学院极限试航员', '元帅之女'],
      职业: ['操舵手'],
      性格: '嘴硬好胜，讨厌被家世定义。出航前总会把船体的受力点一一检查过才肯松缆。',
      喜爱: '贴浪切弯、握舵时掌心的震颤、水果硬糖，以及能跟上她节奏的人。',
      外貌特质: '蜜金色微卷长发间藏着深海青蓝的挑染，浅蓝鳍耳半透明。头顶一根呆毛随心情晃动。',
      衣物装饰: '白色水手服配藏青领和酒红领巾，额头箍着宽边防风镜。肩头常站着戴黑色礼帽的金刚鹦鹉杰克。',
      背景故事:
        '为了踏上甲板，安娜掏空积蓄买下了「幻海步履」。在索伦蒂斯海军学校，她的极限驾驶和切浪避障稳居第一，火控和舰队协同却连年挂科。每次艾璃丝改完「风暴旗号」，她就迫不及待地要去外海试一趟。',
      属性: {
        力量: 8,
        敏捷: 16,
        体质: 9,
        智力: 10,
        精神: 12,
      },
      资源: { HP: 18450, SP: 26000, MP: 42000 },
      技能: [
        {
          名称: '贴浪急回旋',
          品质: '史诗',
          类型: '主动',
          标签: '[敏捷][驾驶][机动]',
          效果: {
            切浪: '借浪峰抬起艇首，急转绕过暗礁。',
            抢线: '利用回流切入内侧航线。',
          },
          描述: '「副驾，咬紧牙！要转了！」',
        },
        {
          名称: '杰克的空中报点',
          品质: '稀有',
          类型: '主动',
          标签: '[侦察][预警][领航]',
          效果: {
            高空侦察: '杰克飞至上空，报告风速与视野死角中的障碍。',
          },
          描述: '「右舷！右舷！安娜你听见没有！」',
        },
      ],
      装备: [
        {
          名称: '幻海步履',
          品质: '稀有',
          类型: '腿环',
          标签: '[魔导][陆行]',
          效果: {
            陆行: '维持双腿形态，长时间佩戴会令足踝酸痛。',
          },
        },
      ],
      背包: [
        {
          名称: '试航补给',
          分类: '消耗品',
          内容: [
            { 名称: '水果胶糖', 数量: 6, 品质: '优良' },
            { 名称: '赤牛碳酸能量饮料', 数量: 1, 品质: '优良' },
          ],
        },
      ],
    } as unknown as CharacterData,
  },
  {
    id: 'venus-full',
    name: '维纳丝（Venus）',
    portraitSources: ['https://files.catbox.moe/64qr7k.png', OFFLINE_PORTRAIT_FALLBACK],
    visualConfig: {
      schema_version: 2,
      登场台词: '比本王更夺目？好啊！来吧！这将会是全世界最精彩的表演！Sopraffino！',
      gallery: [{ sources: ['https://files.catbox.moe/64qr7k.png'] }],
    },
    data: {
      姓名: '维纳丝·珀菈·索伦蒂斯',
      生命层级: '第六层级',
      等级: 24,
      种族: '半人鱼',
      身份: ['索伦蒂斯女王', '至高的阿芙罗黛蒂'],
      职业: ['帕纳索斯大学演艺科客座教授'],
      性格: '嗯↗哈↘哈↗哈！吾就是吾！张扬自信，喜怒全写在脸上。没人注意时会偷偷拨响脚踝的金铃。',
      喜爱: '歌舞、服饰、珠宝、舞台、建筑、庆典，享受站在百万人的视线中心。',
      外貌特质:
        '210岁，外表21岁，身高160cm。浅金微卷长发及臀，青柠绿吊眼，半透明浅蓝鳍耳佩着金铃。笑时露出两颗小虎牙，腰腹覆有浅金半透明鱼鳞，双腿可化为亮金鱼尾。',
      衣物装饰:
        '尖顶镂空金冠镶嵌深海珍珠与绿宝石。纯白挂脖短上衣配绿宝石金领、泡泡纱袖和金护腕，高开衩白裙垂着金币与金铃流苏，脚穿金色绑带高跟凉鞋。',
      背景故事:
        '索伦蒂斯初代人类国王与人鱼女王的混血独女，自幼跟随姨妈瑟涟接触舞台与音乐。母亲在深海救援中失踪，父亲退位寻妻未归，维纳丝在22岁时独自担起守护双界的责任。亲政数十年后，她在东海异象中晋升第六层级，在全国观众眼前将深海巨兽轰成了彩色泡沫。',
      属性: {
        力量: '4 + 5 + 3 = 12',
        敏捷: '5 + 5 + 5 = 15',
        体质: '5 + 5 + 4 = 14',
        智力: '5 + 5 + 4 = 14',
        精神: '6 + 5 + 7 = 18',
      },
      资源: { HP: 56073, MP: 128000, SP: 108000 },
      技能: [
        {
          名称: '晶钻进行曲·快板',
          品质: '神话',
          类型: '主动',
          消耗: '攻击: 16000 MP 与 8000 SP',
          标签: '[精神][范围:5][伤害][增益][控制][艺术][威力:7000][连击]',
          效果: {
            晶钻爆奏: '对范围内敌方造成70%能量伤害 + 30%精神伤害',
            喝彩进行曲: '范围内友方获得先攻检定+6、伤害增幅+25%、暴击倍率+0.1、状态抵抗+6，持续3回合',
            '微弱法则[煌海梦幻大剧场]':
              '展开[晶钻舞台]3回合；敌方进行精神+d20 DC28检定，失败则[眩晕]1回合并[魅惑]1回合：无法对维纳丝及其友方主动攻击',
          },
          描述: '她抬足叩响金铃，晶钻沿节拍炸开；喝彩越盛，队友的步伐便越无可阻挡。',
        },
        {
          名称: '碎星剑舞',
          品质: '神话',
          类型: '主动',
          消耗: '动作: 12000 MP 与 10000 SP',
          标签: '[敏捷][范围:5][伤害][增益][控制][艺术][威力:6000][多段]',
          效果: {
            星屑斩击: '对范围内敌方造成100%物理伤害',
            共演舞步: '自身获得闪避检定+8、先攻检定+6；范围内友方获得敏捷检定+5，持续5回合',
            '微弱法则[煌海梦幻大剧场]': '敌方进行精神+d20 DC28检定，失败则[易伤]3回合：受到的伤害增加25%',
          },
          描述: '她以剑锋划出明亮的节拍，连钻石也会应和旋律，碎成环绕舞台的星尘。',
        },
        {
          名称: '金铃咏叹调',
          品质: '神话',
          类型: '主动',
          消耗: '动作: 12000 MP 与 10000 SP',
          标签: '[精神][范围:5][增益][防护][艺术][持续]',
          效果: {
            晶钻护盾: '范围内友方获得10000点晶钻护盾，持续3回合',
            璀璨守护: '持有晶钻护盾时，防御+2000、伤害减免+25%',
            '微弱法则[煌海梦幻大剧场]': '受影响友方首次抵抗恐惧、魅惑、混乱等精神类负面状态失败时可重骰1次，1次/战斗',
          },
          描述: '她挥手洒下如雨的宝石，所有共演者都披上星光般坚不可摧的礼服。',
        },
        {
          名称: '天生的主角',
          品质: '神话',
          类型: '被动',
          标签: '[体质][自身][功能][表演]',
          效果: {
            完美体魄: '体质检定+6、精神检定+6',
            艺术优势: '使用所有艺术相关技能时，相关检定获得[优势]',
            '微弱法则[煌海梦幻大剧场]': '使用艺术相关技能时，若处于[劣势]，可取消该次劣势，1次/战斗',
          },
          描述: '她的呼吸、肌肉与灵魂都为舞台而生；只要幕布升起，便没有任何人能演得比她更好。',
        },
      ],
      装备: [
        {
          名称: '潮汐星核冠冕',
          品质: '神话',
          类型: '头饰',
          标签: '[防御:1500][徽记:索伦蒂斯王室]',
          效果: { 精神检定修正: '+8', 法力恢复: '每回合恢复5%最大MP' },
          描述: '汇聚了无尽海深处魔力结晶的王冠，是权力的绝对象征。',
        },
      ],
      登神长阶: {
        神位: '至高的阿芙罗黛蒂',
        法则: [
          {
            名称: '煌海梦幻大剧场',
            被动效果: {
              吾乃主角: '概念免疫精神控制与存在抹除。',
              万众注目: '禁止隐身、下毒、背刺与暗杀，违规者全状态暴降。',
            },
            主动效果: {
              实况转播: '展开覆盖全国的全息天空投影。',
              共演: '随战斗回合数与观众欢呼声叠加双方全检定与伤害增幅。',
              谢幕: '剧场内战败或死亡者，强制化为彩色泡沫飘散',
            },
            描述: '第六层级开放式舞台界域。知名度决定舞台延伸范围，观众的注视与情感共鸣化为演出强度与魔力。',
          },
        ],
      },
    } as unknown as CharacterData,
  },
  {
    id: 'plain',
    name: '普通角色（无立绘路径）',
    portraitSources: [],
    data: {
      姓名: '示例·普通角色',
      等级: 6,
      种族: '人类',
      身份: ['巡林者'],
      职业: ['斥候'],
      性格: '谨慎、寡言。',
      背景故事: '在边境林地巡行的斥候，习惯独自行动。',
      属性: { 力量: 8, 敏捷: 12, 体质: 10, 智力: 7, 精神: 9 },
      资源: { HP: 420, MP: 180, SP: 240 },
      技能: [{ 名称: '影袭', 品质: '稀有', 类型: '主动', 标签: '[敏捷][单体]' }],
      装备: [{ 名称: '短弓', 品质: '普通', 标签: '[武器]' }],
      背包: [{ 名称: '干粮', 分类: '消耗品', 内容: [{ 名称: '肉干', 数量: 5, 品质: '普通' }] }],
    } as unknown as CharacterData,
  },
  {
    id: 'siren-full',
    name: '瑟涟·赛瑞利亚',
    portraitSources: [sirenGallery],
    visualConfig: {
      schema_version: 2,
      gallery: [{ sources: [sirenGallery] }],
      登场台词: '没事了，乖，不用怕。今晚风浪大，早点回屋睡，只要天穹还亮着，妈妈就在这里。',
    },
    data: {
      姓名: '瑟涟·赛瑞利亚',
      生命层级: '第四层级',
      种族: '深海原生人鱼',
      身份: ['赛瑞利亚领主'],
      职业: ['幻光天穹守望者'],
      性格: '说话轻缓，总会先听人把话说完。遇到风浪时，她习惯把人护在身后，自己累了却只说想靠一会儿。',
      喜爱: '听孩子们跑调的合唱，翻看卷了边的《大陆全域地理志》，听旅人形容踩在落叶上的感觉。',
      外貌特质: '银白发间浮着微光，浅蓝鳍耳近乎透明。淡紫色眼睛总带着笑意，宽大的鱼尾从银白渐变为幽蓝。',
      衣物装饰: '白色泡泡袖上衣，系着淡金绣花的干枯玫瑰粉围裙。左手戴一枚素银戒，腕间扣着妹妹留下的旧珊瑚环。',
      背景故事:
        '复兴纪元293年，灾厄吞没了西南深海故都。妹妹帕菈蒂丝率军赴援，从此音讯全无。瑟涟以法则「摇篮」护住幸存者，带着典籍与幻光生态母株上浮，在海面升起水母天穹，建起赛瑞利亚。\n\n近两百年来，她每夜都在苍籁剧场唱起《摇篮曲》。歌声安抚着城里的孩子与海底的梦鲸，也替她向妹妹报一声平安。长年维系天穹使她从第六层级跌至第四层级，她却总对晚辈说没事。',
      // DLC 仅给出生命层级，等级与五维供 Lab 排版预览。
      等级: 14,
      属性: { 力量: 5, 敏捷: 6, 体质: 7, 智力: 13, 精神: 16 },
      技能: [
        {
          名称: '摇篮曲',
          类型: '主动',
          标签: '[音律][安抚]',
          效果: { 苍籁剧场: '每夜在外层平台独唱，让城中居民安眠，安抚深海梦鲸躁动的梦境。' },
          描述: '这首歌有一半是唱给妹妹听的。',
        },
        {
          名称: '幻光天穹',
          类型: '被动',
          标签: '[守护][深海]',
          效果: { 守望: '维系天穹运转与周边海域的生态平衡，缓冲来自群岛腹地的异常位面活动。' },
        },
      ],
      装备: [
        { 名称: '古旧的珊瑚环', 类型: '腕饰', 描述: '妹妹帕菈蒂丝留下的旧物。听旅人讲起陆地时，她会不自觉地摩挲它。' },
        { 名称: '贝壳与海星串饰', 类型: '项链', 描述: '城里的孩子们亲手串起彩色贝壳和风化海星，送给他们的「妈妈」。' },
      ],
      背包: [
        {
          名称: '随身物品',
          分类: '杂物',
          内容: [{ 名称: '薄荷冰晶' }, { 名称: '蜂蜜花茶' }, { 名称: '《大陆全域地理志》' }],
        },
      ],
      登神长阶: {
        法则: [
          {
            名称: '摇篮',
            描述: '深海故都沉没的那一夜，瑟涟以「摇篮」护住幸存的族人。如今她仍用歌声托起幻光水母天穹，守着这片海与天穹下的万家灯火。',
          },
        ],
      },
    } as unknown as CharacterData,
  },
  {
    id: 'lumi-full',
    name: '露弥',
    portraitSources: [lumiGallery],
    visualConfig: {
      schema_version: 2,
      gallery: [{ sources: [lumiGallery] }],
      登场台词: '哼，这可是暗夜与群星的封印……咳，打赏放帽子里，记得把你的名字写进本小姐的笔记本！',
    },
    data: {
      姓名: '露弥',
      生命层级: '第三层级',
      种族: '人类',
      身份: ['假面旅人'],
      职业: ['巡游卖艺诗人'],
      性格: '爱出风头，喜欢压低帽檐故作神秘。被追问过去时，总用一阵大笑岔开话题。',
      喜爱: '满街的喝彩、印着地名的纸签、各地的船票，还有刚出锅的路边小吃。',
      外貌特质: '银白长发泛着冷紫色的光，翠绿的眼睛里带着狡黠的笑意。右眼旁贴着一副黑底金纹的半面具。',
      衣物装饰: '宽檐礼帽别着蓝玫瑰与长羽，燕尾外套翻出酒红色的内衬。腰侧的皮包里装着笔记和船票钱。',
      背景故事:
        '露弥在索伦蒂斯一处偏远的沙滩醒来。她记不起过去，右眼旁的半面具怎么也摘不下来。\n\n她靠歌声和水戏法一路卖艺，想攒够船票钱，去潮汐王座或赛瑞利亚的大舞台看看。可每回攒到一点，港口摊贩就又摆出了新鲜小吃。\n\n散场几天后，给过她打赏的熟客常常认不出她。她会愣一下，再扬起下巴，郑重地介绍自己。',
      // DLC 未指定等级与五维，以下仅供 DX Lab 预览。
      等级: 11,
      属性: { 力量: 5, 敏捷: 12, 体质: 7, 智力: 10, 精神: 14 },
      技能: [
        {
          名称: '街头演艺与水戏法',
          类型: '主动',
          标签: '[水系][演艺]',
          效果: { 即兴演出: '随着歌声把细小的水流编成水环与水幕，引得街边的观众驻足。' },
          描述: '散场以后，她还会偷偷练习白天没学会的曲子。',
        },
        {
          名称: '应急水幕',
          类型: '被动',
          效果: { 护身: '遇险时，水流会自行涌起，在她身边结成一道水幕。' },
          描述: '雕虫小技，尽在本小姐计算之中。',
        },
      ],
      装备: [
        {
          名称: '永夜假面',
          品质: '传说',
          类型: '面饰',
          描述: '贴合右眼的黑金半面具，改变了她的声音。分别后，萍水相逢的人会渐渐忘记她的名字与模样。纸笔记录能抵抗遗忘。',
        },
      ],
      背包: [
        {
          名称: '随身皮包',
          分类: '杂物',
          内容: [
            {
              名称: '被海水浸皱的厚重笔记',
              描述: '前半册是诗稿、登场台词和船票账目。后半册，写着每一个还记得她的人。',
            },
            { 名称: '地名纸签' },
            { 名称: '船票钱' },
          ],
        },
      ],
    } as unknown as CharacterData,
  },
];

export type LabTheme = IllustratedV2Theme | 'astra-01' | 'astra-01-auto' | 'folio-01' | 'folio-02';
export const dxLabThemes: { id: LabTheme; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'astra-01', label: 'Astra-01' },
  { id: 'astra-01-auto', label: 'Astra-01 Auto' },
  { id: 'folio-01', label: 'Folio-01 · 紋章' },
  { id: 'folio-02', label: 'Folio-02 · 夜刻' },
  { id: 'iris', label: 'Iris' },
  { id: 'anastasia', label: 'Anastasia' },
  { id: 'venus', label: 'Venus' },
  { id: 'seren', label: 'Siren' },
  { id: 'lumi', label: 'Lumi' },
];
