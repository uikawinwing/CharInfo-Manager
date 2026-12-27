import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { load } from 'js-yaml';

import { createEmptyProfile } from '../../src/char_info_shared/characterProfile.ts';
import {
  chatPreviewData,
  buildProfileEditorViewerPreviewData,
  buildProfileEditorViewerPreviewYaml,
  buildProfileEditorViewerVisualOverride,
  normalizeProfileEditorViewerPastedText,
  resolveProfileEditorViewerPreviewYaml,
} from '../../src/char_info_profile_editor/viewerPreview.ts';

const profile = {
  ...createEmptyProfile('千爻'),
  raceColor: '#11AABB',
  tierColor: '#CC22DD',
  entranceQuote: '这是尚未保存的草稿台词。',
  remoteGalleryUrl: 'https://img.example.test/api/public/gallery/uika/qianyao',
  gallery: [{ title: '主立绘', sources: ['https://example.com/url0.png', 'https://example.com/url1.png'] }],
  metadata: {
    author: '测试作者',
    sex: '女',
    race: '东方龙裔',
    story_sections: [
      { title: '第一章', content: '第一段尚未保存的展示故事。' },
      { title: '第二章', content: '第二段尚未保存的展示故事。' },
    ],
  },
};

test('角色卡预览 默认示例资料覆盖 立绘角色卡 每个分页所需的展示内容', () => {
  const direct = buildProfileEditorViewerPreviewData(profile);
  const parsed = load(buildProfileEditorViewerPreviewYaml(profile));

  assert.deepEqual(parsed, direct);
  assert.equal(direct.姓名, '千爻');
  assert.equal(parsed.姓名, '千爻');
  assert.equal(parsed.种族, '东方龙裔');
  assert.equal(buildProfileEditorViewerPreviewData(createEmptyProfile('千爻')).种族, '其他');
  assert.equal(parsed.等级, 1);
  assert.deepEqual(parsed.属性, { 力量: 10, 敏捷: 10, 体质: 10, 智力: 10, 精神: 10 });
  assert.ok(Array.isArray(parsed.身份) && parsed.身份.length > 0);
  assert.ok(Array.isArray(parsed.职业) && parsed.职业.length > 0);
  assert.ok(parsed.性格);
  assert.ok(Array.isArray(parsed.喜爱) && parsed.喜爱.length > 0);
  assert.ok(parsed.外貌特质);
  assert.ok(parsed.衣物装饰);
  assert.ok(Array.isArray(parsed.技能) && parsed.技能.length >= 2);
  assert.ok(Array.isArray(parsed.装备) && parsed.装备.length > 0);
  assert.ok(Array.isArray(parsed.道具) && parsed.道具.length > 0);
  assert.ok(Array.isArray(parsed.状态效果) && parsed.状态效果.length > 0);
  assert.ok(parsed.登神长阶?.神位);
  assert.ok(parsed.登神长阶?.神国?.名称);
  assert.ok(Array.isArray(parsed.登神长阶?.要素) && parsed.登神长阶.要素.length > 0);
  assert.ok(Array.isArray(parsed.登神长阶?.权能) && parsed.登神长阶.权能.length > 0);
  assert.ok(Array.isArray(parsed.登神长阶?.法则) && parsed.登神长阶.法则.length > 0);
});

test('预览保留仅相册的可见性与封面字段', () => {
  const image = { ...profile.gallery[0], viewerVisible: false, thumbnail: 'https://example.com/poster.png' };
  const preview = buildProfileEditorViewerVisualOverride({ ...profile, gallery: [image] });
  assert.equal(preview.config.gallery[0].viewer_visible, false);
  assert.equal(preview.config.gallery[0].thumbnail, image.thumbnail);
});

test('角色卡预览 预览直接使用未保存 draft 的颜色、台词和完整 fallback sources', () => {
  const override = buildProfileEditorViewerVisualOverride(profile);

  assert.equal(override.characterName, '千爻');
  assert.equal(override.config.__char_info_remote_gallery_scope, 'profile-editor-viewer');
  assert.equal(override.config.custom_racecolor, '#11AABB');
  assert.equal(override.config.custom_tiercolor, '#CC22DD');
  assert.equal(override.config.登场台词, '这是尚未保存的草稿台词。');
  assert.equal(override.config.gallery_pack_url, 'https://img.example.test/api/public/gallery/uika/qianyao');
  assert.deepEqual(override.config.gallery, [
    {
      title: '主立绘',
      sources: ['https://example.com/url0.png', 'https://example.com/url1.png'],
    },
  ]);
  assert.deepEqual(override.config.metadata, profile.metadata);
});

test('角色卡预览 零 metadata 草稿保持干净，不制造空 metadata', () => {
  const emptyOverride = buildProfileEditorViewerVisualOverride(createEmptyProfile('空资料角色'));
  assert.equal(Object.hasOwn(emptyOverride.config, 'metadata'), false);
});

test('角色卡预览 预览可直接使用完整 char_info 或纯 YAML 临时资料', () => {
  const wrapped = '<char_info>\n姓名: 千爻\n等级: 13\n</char_info>';
  assert.equal(normalizeProfileEditorViewerPastedText(wrapped), '姓名: 千爻\n等级: 13');
  assert.equal(normalizeProfileEditorViewerPastedText('姓名: 千爻\n等级: 13'), '姓名: 千爻\n等级: 13');
  assert.equal(resolveProfileEditorViewerPreviewYaml(profile, 'pasted', wrapped), '姓名: 千爻\n等级: 13');
});

test('角色档案编辑器挂载真实 Viewer 作为只读草稿预览，并隔离聊天视觉变量', async () => {
  const profileEditorSource = await readFile(
    new URL('../../src/char_info_profile_editor/FullEditor.vue', import.meta.url),
    'utf8',
  );
  const editorStyles = await readFile(new URL('../../src/char_info_profile_editor/editor.scss', import.meta.url), 'utf8');
  const viewerSource = await readFile(new URL('../../src/char_info_viewer/App.vue', import.meta.url), 'utf8');

  assert.match(profileEditorSource, /import ViewerApp from '\.\.\/char_info_viewer\/App\.vue'/);
  assert.match(profileEditorSource, /<ViewerApp[\s\S]*embedded[\s\S]*read-only[\s\S]*preview-mode/);
  assert.match(profileEditorSource, /:preview-data="viewerPreviewData"/);
  assert.match(profileEditorSource, /const viewerPreviewSource = computed[\s\S]*?!session\?\.chat \? 'sample' : 'chat'/);
  assert.match(profileEditorSource, /:visual-config-override="viewerPreviewVisualOverride"/);
  assert.match(profileEditorSource, /v-model="viewerPreviewPastedText"/);
  assert.match(profileEditorSource, /完整 &lt;char_info&gt; 或纯 YAML/);
  assert.match(profileEditorSource, /resolveProfileEditorViewerPreviewYaml/);
  assert.match(viewerSource, /props\.previewMode[\s\S]*resolveRemoteGalleryConfig[\s\S]*resolveCharacterVisualPreview/);
  assert.match(viewerSource, /previewData\?: CharacterData/);
  assert.match(
    viewerSource,
    /\[\(\) => props\.yamlText, \(\) => props\.previewData, \(\) => props\.visualConfigOverride\]/,
  );
  assert.match(
    viewerSource,
    /if \(props\.previewMode && props\.previewData\)[\s\S]*applyParsedCharacterData\(props\.previewData, 'strict', \[\]\)/,
  );
  assert.match(profileEditorSource, /updateViewerPreviewScale/);
  assert.match(profileEditorSource, /viewerPreviewMobileLayout/);
  assert.match(
    profileEditorSource,
    /if \(mobileLayout\) \{[\s\S]*viewerPreviewScale\.value = 1;[\s\S]*viewerPreviewCanvasWidth\.value = availableWidth;[\s\S]*return;/,
  );
  assert.match(profileEditorSource, /viewerPreviewMobileLayout\.value[\s\S]*\? \{ width: '100%', transform: 'none' \}/);
  assert.match(profileEditorSource, /示例资料/);
  assert.match(profileEditorSource, /粘贴自己的 CharInfo/);
  assert.match(profileEditorSource, /粘贴完整 &lt;char_info&gt; 或纯 YAML 后，将在这里显示真实角色卡预览/);
  assert.doesNotMatch(profileEditorSource, /viewerPreviewScaleMode/);
  assert.doesNotMatch(profileEditorSource, /原始大小 100%|显示比例/);
  assert.match(
    editorStyles,
    /\.profile-editor-viewer-preview\s*\{[\s\S]*position:\s*fixed;[\s\S]*width:\s*min\(1400px,[\s\S]*height:\s*calc\(100dvh - 24px\)/,
  );
  assert.match(
    editorStyles,
    /\.profile-editor-viewer-preview-canvas\s*\{[\s\S]*width:\s*1200px;[\s\S]*transform-origin:\s*top left;/,
  );
  assert.match(
    editorStyles,
    /\.profile-editor-viewer-preview-stage\s*\{[\s\S]*overflow:\s*hidden;[\s\S]*align-items:\s*center;[\s\S]*justify-content:\s*center;/,
  );
  assert.match(
    editorStyles,
    /@media \(max-width: 900px\)[\s\S]*\.profile-editor-viewer-preview\s*\{[\s\S]*inset:\s*0;[\s\S]*width:\s*100%;[\s\S]*height:\s*100%;[\s\S]*max-width:\s*none;[\s\S]*max-height:\s*none;[\s\S]*transform:\s*none;/,
  );
  assert.match(
    editorStyles,
    /@media \(max-width: 900px\)[\s\S]*\.profile-editor-viewer-preview-stage\s*\{[\s\S]*overflow-x:\s*hidden;[\s\S]*overflow-y:\s*auto;[\s\S]*align-items:\s*flex-start;[\s\S]*justify-content:\s*flex-start;/,
  );
});


test('聊天预览使用当前角色的真实等级、属性及装备，兼容姓名标点且不改动原数据', () => {
  const data = { 等级: 10, 生命层级: '第三层级', 外貌: '黑发', 着装: '披风', 属性: { 力量: 4 }, 装备: { 披风: { 品质: '稀有' } } };
  const records = [{ name: '伊莉丝·德维尔', data }, {name:'另一位',data:{等级:3}}];
  const preview = chatPreviewData('伊莉丝・德维尔', records);
  assert.equal(preview.姓名, '伊莉丝・德维尔');
  assert.equal(preview.等级,10);
  assert.equal(preview.外貌特质, '黑发');
  assert.equal(preview.衣物装饰, '披风');
  preview.属性.力量=7;
  assert.equal(data.属性.力量, 4);
  assert.equal(chatPreviewData('找不到', records), undefined);
  assert.equal(chatPreviewData('伊莉丝・德维尔', [...records, {name:'伊莉丝 德维尔',data:{}}]), undefined);
});

test('从别名打开聊天预览时使用选中关系的资料，保留原档案姓名', () => {
  const records = [{ name: '小雪', data: { 等级: 10 } }, { name: '另一位', data: { 等级: 3 } }];
  const preview = chatPreviewData('傲雪', records, '小雪', ['小雪']);
  assert.equal(preview.姓名, '傲雪');
  assert.equal(preview.等级, 10);
  assert.equal(chatPreviewData('傲雪', records, '另一位', ['小雪']), undefined);
});
