import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const sheetSource = await readFile(
  new URL('../../src/char_info_viewer/components/illustrated/default/IllustratedDefaultSheet.vue', import.meta.url),
  'utf8',
);
const profileSource = await readFile(
  new URL('../../src/char_info_viewer/components/illustrated/default/IllustratedProfilePanel.vue', import.meta.url),
  'utf8',
);
const controllerSource = await readFile(
  new URL('../../src/char_info_viewer/components/illustrated/core/useIllustratedSheetController.ts', import.meta.url),
  'utf8',
);

function sectionBetween(source, start, end) {
  const startIndex = source.indexOf(start);
  const endIndex = source.indexOf(end, startIndex + start.length);
  assert.notEqual(startIndex, -1, `缺少起始标记：${start}`);
  assert.notEqual(endIndex, -1, `缺少结束标记：${end}`);
  return source.slice(startIndex, endIndex);
}

test('立绘角色卡 档案直接接续自定义故事，不另设二级切换', () => {
  assert.match(sheetSource, /<IllustratedProfilePanel[\s\S]*?<article v-if="hasCustomStorySections" class="illustrated-profile-story-view">/u);
  assert.doesNotMatch(sheetSource, /selectProfileSubview|class="illustrated-profile-subnav"/u);
  assert.doesNotMatch(controllerSource, /activeProfileSubview/u);
});

test('自定义故事严格使用 metadata story sections 和作者署名，不在故事视图重复原始 backstory', () => {
  const profileTemplate = sectionBetween(
    sheetSource,
    '<template v-else-if="activeSpecialTab === \'profile\'">',
    '<template v-else-if="activeSpecialTab === \'skills\'">',
  );
  const storyView = sectionBetween(profileTemplate, '<article v-if="hasCustomStorySections" class="illustrated-profile-story-view">', '</article>');

  assert.match(storyView, /vm\.storyAuthorText/u);
  assert.match(storyView, /v-for="\(section, index\) in vm\.storySections"/u);
  assert.match(storyView, /\{\{ section\.title \}\}/u);
  assert.match(storyView, /\{\{ section\.content \}\}/u);
  assert.doesNotMatch(storyView, /vm\.backstoryText/u);
});

test('作者、版本和作者说明在资料页使用独立作者信息块，不混入角色设定卡', () => {
  assert.match(profileSource, /v-if="showCreatorMetadata" class="illustrated-creator-metadata"/u);
  assert.match(profileSource, /vm\.storyAuthorText/u);
  assert.match(profileSource, /vm\.profileVersionText/u);
  assert.match(profileSource, /vm\.authorNoteText/u);
  assert.match(
    profileSource,
    /const showCreatorMetadata = computed\([\s\S]*?!props\.showStats[\s\S]*?storyAuthorText[\s\S]*?profileVersionText[\s\S]*?authorNoteText/u,
  );
});

test('没有自定义故事时不显示二级切换，并把原始背景故事作为档案 fallback', () => {
  assert.match(
    controllerSource,
    /const profileFallbackBackstoryText = computed\(\(\) =>[\s\S]*?readSpecialNpc\(\) && !hasCustomStorySections\.value \? readVm\(\)\.backstoryText : ''/u,
  );
  assert.match(
    controllerSource,
    /hasCustomStorySections = computed\(\(\) => readSpecialNpc\(\) && readVm\(\)\.storySections\.length > 0\)/u,
  );
  assert.match(sheetSource, /^\s+profileFallbackBackstoryText,$/mu);
  assert.match(sheetSource, /^\s+hasCustomStorySections,$/mu);
  assert.match(sheetSource, /:backstory-text="profileFallbackBackstoryText"/u);
  assert.match(profileSource, /backstoryText\?: string/u);
  assert.match(profileSource, /\{ title: '背景故事', text: props\.backstoryText \}/u);
});

test('立绘角色卡 故事页复用 detail panels 整页滚动，并提供 mobile 可读排版', () => {
  assert.match(sheetSource, /\.illustrated-panels\s*\{[\s\S]*?overflow-y:\s*auto;/u);
  assert.match(
    sheetSource,
    /@mixin illustrated-mobile-content[\s\S]*?\.illustrated-profile-story-section\s*\{[\s\S]*?padding:\s*15px 14px;/u,
  );
  assert.match(
    sheetSource,
    /@mixin illustrated-mobile-content[\s\S]*?\.illustrated-profile-story-section p\s*\{[\s\S]*?font-size:\s*calc\(13\.5px \+ var\(--ci-font-size-adjust, 0px\)\);[\s\S]*?line-height:\s*1\.72;/u,
  );
  assert.doesNotMatch(sheetSource, /\.illustrated-profile-story-section\s*\{[^}]*overflow-y:\s*(auto|scroll)/u);
});
