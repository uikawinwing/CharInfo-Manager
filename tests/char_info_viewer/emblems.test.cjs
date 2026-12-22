const assert = require('node:assert/strict');
const test = require('node:test');
const { emblems, resolveEmblem } = require('../../src/char_info_shared/emblems.ts');
const { emblemArt } = require('../../src/char_info_viewer/folio/emblemArt.ts');
const { vines } = require('../../src/char_info_viewer/folio/vinePatterns.ts');
const rules = require('../../src/char_info_viewer/folio/rules.generated.ts').default;
const {
  createEmptyProfile,
  buildManagedEjsBlock,
  inspectManagedBlock,
} = require('../../src/char_info_shared/characterProfile.ts');
const {
  resolveCharacterVisualConfig,
  resolveCharacterVisualPreview,
} = require('../../src/char_info_viewer/services/themeService.ts');
const { buildProfileEditorViewerVisualOverride } = require('../../src/char_info_profile_editor/viewerPreview.ts');
const { readFlashProfileFromChatVariables } = require('../../src/char_info_profile_editor/flashProfile.ts');

test('世界书目录、图案及七套独立藤纹一一对应', () => {
  const all = Object.values(emblems).flat();
  assert.equal(new Set(all.map(e => e.id)).size, all.length);
  assert.deepEqual(all.map(e => e.id).sort(), Object.keys(emblemArt).sort());
  for (const name of [...rules.factions.map(f => f.name), ...rules.organizations]) {
    assert.equal(resolveEmblem({ 身份: name + '成员' })?.name, name);
  }
  assert.equal(new Set(vines.map(v => v.stem)).size, 7);
  assert.equal(new Set(vines.map(v => v.returnLine)).size, 7);
});

test('先组织再国家，同一段内也优先组织；无关键词不显示', () => {
  assert.equal(resolveEmblem({ 身份: '奥古斯提姆帝国骑士', 职业: '注册冒險者公會會員' }).id, 'shield');
  assert.equal(resolveEmblem({ 身份: '亡灵帝国魔法协会讲师' }).id, 'arm');
  assert.equal(resolveEmblem({ 身份: ['旅人', '伯倫斯樞紐月帷院正式成員'] }).id, 'orbits');
  assert.equal(resolveEmblem({ 身份: '聯合海防巡邏隊隊長' }).id, 'fleet');
  for (const 身份 of ['普通冒险者', '魔法协会访客', '前金狮商会会长', '时钟塔学院学生'])
    assert.equal(resolveEmblem({ 身份 }), undefined);
});

test('自动、指定和关闭在预览、世界书、聊天读取和快速编辑间保持一致', () => {
  const data = { 姓名: '测试角色', 身份: '冒险者公会会员' };
  for (const [emblem, expected] of [
    [undefined, 'shield'],
    ['lantern', 'lantern'],
    ['off', undefined],
  ]) {
    const profile = createEmptyProfile(data.姓名);
    if (emblem) profile.emblem = emblem;
    if (emblem === 'lantern') { profile.flagStyle = 'lily'; profile.inkColor = '#6242AC'; }
    profile.gallery[0].sources = ['https://example.org/test.png'];
    const block = buildManagedEjsBlock(profile);
    assert.equal(inspectManagedBlock(block).profile.emblem, emblem);
    assert.equal(inspectManagedBlock(block).profile.inkColor, profile.inkColor);
    assert.equal(inspectManagedBlock(block).profile.flagStyle, profile.flagStyle);
    const { config } = buildProfileEditorViewerVisualOverride(profile);
    assert.equal(resolveEmblem(resolveCharacterVisualPreview(data, data.姓名, config))?.id, expected);
    assert.equal(resolveCharacterVisualPreview(data, data.姓名, config).flagStyle, profile.flagStyle);
    const saved = {};
    new Function('getLocalVar', 'setLocalVar', block.slice(block.indexOf('<%_') + 3, block.indexOf('_%>')))(() => undefined, (path, value) => {
      if (path.startsWith('char_info.profiles')) saved[data.姓名] = value;
    });
    const chat = { char_info: { profiles: saved } };
    assert.equal(resolveEmblem(resolveCharacterVisualConfig(data, chat))?.id, expected);
    assert.equal(readFlashProfileFromChatVariables(data.姓名, chat).emblem, emblem);
    assert.equal(readFlashProfileFromChatVariables(data.姓名, chat).flagStyle, profile.flagStyle);
    assert.equal(resolveCharacterVisualConfig(data, chat).flagStyle, profile.flagStyle);
    assert.equal(resolveCharacterVisualConfig(data, chat).custom_inkcolor, profile.inkColor);
    assert.equal(readFlashProfileFromChatVariables(data.姓名, chat).inkColor, profile.inkColor);
  }
});

test('五种旗形均可指定，未知旗形回退种族样式', () => {
  const { flagStyles, normalizeFlagStyle } = require('../../src/char_info_shared/flagStyles.ts');
  assert.equal(new Set(Object.values(flagStyles).map(style => style.hem)).size, 5);
  for (const key of Object.keys(flagStyles)) assert.equal(normalizeFlagStyle(key), key);
  for (const value of [undefined, 'unknown', 'constructor', '__proto__']) assert.equal(normalizeFlagStyle(value), undefined);
});
