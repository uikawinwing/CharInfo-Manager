# 消息与角色档案格式

[返回首页](../README.md) · [使用角色档案编辑器](profile-editor.md) · [排查显示问题](troubleshooting.md)

## 在消息里输出角色资料

在助手回复的正文中写完整的 `<char_info>` 区块。每个角色单独一块，包含姓名，以及生命层级、等级、种族中的至少一项。正文使用 `<gametxt>` 时，把角色区块放在其中，放在思考区块之外。无需配置酒馆正则或 `$1` 捕获。

```text
<char_info>
姓名: 艾莉诺
生命层级: 第四层级
等级: 13
种族: 人类
技能:
  - 名称: 慈爱之吻
    品质: 史诗
    类型: 主动
    标签: [精神, 治疗]
    效果: |
      微弱要素[圣吻之诺]: 此吻无法被闪避或抵抗，必定命中目标
      神圣契约: 为友方目标恢复生命值，并施加祝福。
</char_info>
```

角色卡可以显示属性、资源、技能、装备、背包、状态效果、登神长阶和背景故事。技能、装备和道具的效果名可以带方括号，如上例的 `微弱要素[圣吻之诺]`。图片由档案提供，消息里不用重复输出网址。

## 姓名与别名的查找顺序

1. 精确匹配完整姓名。
2. 用 Unicode NFKC 归一化后仅保留文字、数字和组合音标，兼容全半角、空格和中点等差异。英文字母大小写及简繁字仍有区别。
3. 前两步均未命中时，按相同规则匹配创作者填写的别名。不会截取称号或按部分文字猜测。

任一步出现多个候选就停止匹配，请改用完整姓名。消息保留原姓名，编辑器沿用已有档案的键名。别名不会给 MVU 关系列表改名。

## v3 自定义变量

例如，在编辑器中给露弥设置文本变量 `role_color`，值为 `#A9DBC3`。其他脚本可从当前聊天读取这个值。

```ts
const profile = getVariables({ type: 'chat' }).char_info?.profiles?.['露弥'];
const roleColor = profile?.role_color;
```

世界书的 `const profile` 配置以 `customVariables` 对象保存这些值。v1/v2 档案在保存时才升级，配置中额外的顶层 JSON 字段，以及标准 `setLocalVar` 档案输出对象中手写的静态扩展字段，会转入自定义变量。无法安全读取的动态扩展字段或同名冲突会阻止保存。聊天档案用 `custom_variable_keys` 记录由编辑器管理的变量名。删除或改名只会清理之前管理的键，其他脚本独立写入的顶层字段会保留在聊天中。快速保存只合并本次更改的变量，不会用旧聊天副本恢复世界书已删除的变量。请把手写逻辑放在管理区块标记之外，区块内生成的执行代码会在保存时重建。

已有的 `aliases` 文本数组、`emblem` 纹章、`flagStyle` 挂旗和 `custom_inkcolor` 文字色调在兼容时转入对应的内置设置。格式不匹配或同名值冲突时，编辑器会暂停写入。

## 图库与状态栏

- 查看器读取 `char_info.profiles[姓名].gallery`。同一项的 `sources` 是同一张图的备用来源，加载失败时依次尝试。`viewer_visible: false` 的图片只放进相册。没有可展示图片时回退到普通角色卡。
- 远程图库地址保存在 `gallery_pack_url`，协议标记为 `char-info-gallery-pack`。远程读取结果不会回写聊天或世界书。参见 [ImgBed 上传协议](imgbed-upload-protocol.md) 和 [旧版弹窗协议](imgbed-bridge.md)。
- 可选的 `portrait_framing` 以每张图的首选媒体 URL 为键。每项可以有通用构图 `base` 和手机覆盖 `mobile`。构图的 `x` 和 `y` 是 0–100 的对齐百分比，`zoom` 是 1–3 的放大倍数。`fit: true` 表示从完整显示开始缩放，省略时从铺满画面开始。未调整的图片保留主题默认值。
- 头像单独写入 `status.externalAvatars.partners[姓名].url`。状态栏相簿从档案单向写入 `status.externalGalleries.partners[姓名].images`，不会反向覆盖角色档案。
- 状态栏相簿接受 PNG、JPG、JPEG、GIF、APNG、WebP 和 AVIF。视频可保留在档案里，状态栏会尝试可用的图片来源或缩略图。没有合适图片时跳过该项并提示。Catbox 动画与视频保留原始 URL。
- `登场台词` 和配色可省略。颜色使用 `#RRGGBB`。`custom_tiercolor`、`custom_racecolor`、`custom_inkcolor` 分别用于默认立绘卡的背景、装饰与文字。

## 数据存在哪里

| 范围 | 内容 |
| --- | --- |
| `chat` | `char_info.profiles`、生成立绘的关联记录、状态栏头像和相簿。每个聊天独立保存。 |
| `message` | MVU 剧情快照与关系列表，每个 Swipe 独立。 |
| `character` | 不存 NPC 展示档案，避免把其他聊天的旧资料带过来。 |
| `script` | 查看器和生图等设置，不存剧情或角色档案。 |
| `global` | 不保存 CharInfo 项目数据。 |

## 维护旧世界书

从 v0.3.0 起，查看器不再从 `char_info_visuals`、`char_info.visual`、`char_info.visuals`、正文旧图片字段或变量占位符读取角色立绘。编辑器能识别的旧图片、颜色与登场台词会预填到表单里，确认保存后才迁移。无法静态确认的动态 EJS 会暂停迁移。

下面的 v1 手写示例仅用于对照旧条目。新档案请用编辑器生成，不要把这段代码叠加到已有档案里。

```ejs
<%_
const characterName = '角色姓名';
const avatarUrl = 'https://example.com/avatar-crop.webp';
const gallery = [
  { title: '主立绘', sources: ['https://example.com/character-main.webp'] },
  { title: '日常服', sources: ['https://example.com/character-alt.avif'] },
];

setLocalVar(`char_info.profiles[${JSON.stringify(characterName)}]`, {
  schema_version: 1,
  custom_racecolor: '#78C8F0',
  custom_tiercolor: '#A855F7',
  '登场台词': '用一句话留下角色的第一印象。',
  gallery,
});
setLocalVar(
  `status.externalAvatars.partners[${JSON.stringify(characterName)}].url`,
  avatarUrl,
);
_%>
```

## 对白和心声（可选）

在「CharInfo 设置 → 界面与外观」分别打开「对白美化」和「折叠心声」。两者默认关闭，作用范围沿用「显示楼层数」。关闭时保留酒馆原来的显示，包括心声正文。折叠只影响阅读界面，聊天原文和发给模型的内容不变。

给模型的格式提示可以这样写：

```text
每次说话用 <say name="角色名" mood="情绪">台词</say>，未说出口的想法用 <thought name="角色名" mood="情绪">心声</thought>。
每个区块独占一行，标签成对闭合。name 必填，mood 可省略。旁白另起一段，不加标签。使用 gametxt 时把它们放在正文中。
```

```xml
<gametxt>
莉雅勉强挤出一个笑容。

<say name="莉雅" mood="开心">「好久不见呀！」</say>
<thought name="莉雅" mood="恐惧">为什么偏偏是他……</thought>

桥下的摆渡人悄悄收起了船桨。

<thought name="摆渡人">现在还不能让他们过河。</thought>
</gametxt>
```

紧跟同名对白的心声入口显示在姓名旁。其他心声在原位置显示「某某的心声」。点一下展开，再点收起。酒馆或其他扩展改写了正文，导致无法安全定位时，会保留原文。

- 「仅有图片的角色」在头像加载成功后才显示对白排版。「全部角色」为无图角色显示引号，不生成首字头像。
- 本地图库标题和远程图库文件名可用 `表情：开心`、`表情：恐惧.webp` 等。也可用与 mood 一致的标题。优先匹配情绪，找不到时依次尝试通用表情、头像、封面和标题为 `主立绘` 的图片。隐藏在角色卡图库之外的表情也能按标题匹配。
- 可在角色档案编辑器第 2 步添加文本自定义变量 `thought_theme`，值用 `paper`（旧信笺）、`mist`（紫藤雾）或 `sea`（月下海）。未指定时沿用玩家设置。心声展开后才加载自己的表情，允许与对白不同。

### 给对白加潜台词

打开「查看器设置 → 界面与外观 → 对白美化」后，在「潜台词」选择「点击显示」（默认）、「始终显示」或「隐藏」。点击模式下，点线标出有潜台词的词句，点一下显示上方的小字，再点收起。也可聚焦后按 Enter 或空格。每处独立切换。

```xml
<gametxt>
莉雅把手藏到背后。

<say name="莉雅" mood="开心">“<ruby><b>我没事</b><rt><b>别走</b></rt></ruby>，你<ruby>先回去吧<rt>再陪我一会儿</rt></ruby>。”</say>
<thought name="莉雅" mood="恐惧">他要是真走了怎么办？</thought>
</gametxt>
```

每个 `<ruby>` 包含一句表面话和一个 `<rt>` 潜台词，二者可分别加 `<b>` 或 `<strong>`。只在 `<say>` 中使用，旁白的普通注音不受设置影响。关闭对白美化会恢复酒馆原始显示。此功能只负责显示，需让模型按示例输出潜台词。
