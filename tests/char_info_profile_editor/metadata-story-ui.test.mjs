import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const editorStyles = await readFile(new URL('../../src/char_info_profile_editor/editor.scss', import.meta.url), 'utf8');
const appSource = await readFile(new URL('../../src/char_info_profile_editor/FullEditor.vue', import.meta.url), 'utf8');
const galleryStepSource = await readFile(
  new URL('../../src/char_info_profile_editor/components/GalleryStep.vue', import.meta.url),
  'utf8',
);

function sectionBetween(start, end) {
  const startIndex = appSource.indexOf(start);
  const endIndex = appSource.indexOf(end, startIndex + start.length);
  assert.notEqual(startIndex, -1, `缺少起始标记：${start}`);
  assert.notEqual(endIndex, -1, `缺少结束标记：${end}`);
  return appSource.slice(startIndex, endIndex);
}

test('角色档案编辑器 资料栏将登场台词与角色故事归入展示文案', () => {
  const profilePanel = sectionBetween('id="profile-fields"', 'id="gallery-fields"') + sectionBetween('id="extra-fields"', '<template #footer>');

  const basicInfoIndex = profilePanel.indexOf('<h3>基本资料</h3>');
  const presentationIndex = profilePanel.indexOf('<h3>角色展示文案</h3>');
  const storyIndex = profilePanel.indexOf('<h4>角色故事</h4>');
  const authorInfoIndex = profilePanel.indexOf('<h3>作者署名</h3>');
  assert.ok(basicInfoIndex >= 0 && basicInfoIndex < presentationIndex);
  assert.ok(presentationIndex < storyIndex);
  assert.ok(storyIndex < authorInfoIndex);
  const presentation = sectionBetween(
    '<section class="metadata-editor-panel presentation-editor-panel">',
    '</section>',
  );
  assert.match(presentation, /v-model="profile\.entranceQuote"[\s\S]*?<h4>角色故事<\/h4>/u);

  assert.match(profilePanel, /v-model="profile\.characterName"/u);
  assert.match(profilePanel, /v-model="profile\.metadata\.sex"/u);
  assert.match(profilePanel, /v-model="profile\.metadata\.race"/u);
  assert.match(profilePanel, /v-model="profile\.metadata\.author"/u);
  assert.match(profilePanel, /v-model="profile\.metadata\.version"/u);
  assert.match(profilePanel, /v-model="profile\.metadata\.authorNote"/u);
  assert.doesNotMatch(profilePanel, /v-model="profile\.avatarUrl"/u, '头像应与相册放在同一步，而不是基本资料');
  assert.match(profilePanel, /v-for="\(section, index\) in profile\.metadata\.storySections"/u);
  assert.match(profilePanel, /:key="section\.id"/u);
  assert.match(profilePanel, /@click="addStorySection"/u);
  assert.match(profilePanel, /@click="moveStorySection\(index, -1\)"/u);
  assert.match(profilePanel, /@click="moveStorySection\(index, 1\)"/u);
  assert.match(profilePanel, /@click="removeStorySection\(index\)"/u);
  assert.doesNotMatch(profilePanel, /背景故事/u, '角色档案编辑器 UI 不应暴露生成的背景故事字段');
  assert.doesNotMatch(profilePanel, /Viewer|story_sections|编辑器内部排序 ID/u, '角色档案编辑器可见文案不应暴露实现术语');
});

test('角色档案编辑器 图库栏由独立 GalleryStep 管理唯一用途、批量显示范围与用途标签', () => {
  const gallerySection = sectionBetween('id="gallery-fields"', 'id="appearance-fields"');

  assert.match(gallerySection, /aria-label="相册与头像"/u);
  assert.match(gallerySection, /<GalleryStep/u);
  assert.match(gallerySection, /:avatar-url="profile\.avatarUrl"/u);
  assert.match(gallerySection, /:cover-url="profile\.coverUrl"/u);
  assert.match(galleryStepSource, /<span class="field-label">主立绘<\/span>/u);
  assert.match(galleryStepSource, /<span class="field-label">状态栏头像<\/span>/u);
  assert.match(galleryStepSource, /<span class="field-label">角色库封面<\/span>/u);
  assert.match(galleryStepSource, /显示于角色卡/u);
  assert.match(galleryStepSource, /仅相册/u);
  assert.match(galleryStepSource, /class="usage-pill/u);
  assert.match(galleryStepSource, /批量选择/u);
});

test('角色档案编辑器编辑态 story id 不会进入序列化 metadata', () => {
  const serializer = sectionBetween('function toSerializableMetadata()', 'function toFullSerializableProfile()');

  assert.match(serializer, /storySections\.map\(\(\{ title, content \}\) => \(\{ title, content \}\)\)/u);
  assert.match(serializer, /version:\s*profile\.metadata\.version/u);
  assert.match(serializer, /author_note:\s*profile\.metadata\.authorNote/u);
  assert.match(serializer, /story_sections:\s*storySections/u);
  assert.doesNotMatch(serializer, /\bid\b/u);
  assert.match(appSource, /profile\.metadata\.storySections\.splice\(0, profile\.metadata\.storySections\.length, \.\.\.editable\.metadata\.storySections\)/u);
});

test('角色档案编辑器 metadata/story UI 在 mobile 与 force-mobile 下保持单列和可触控操作', () => {
  assert.match(
    editorStyles,
    /@mixin mobile-manager-layout[\s\S]*?\.metadata-field-grid,[\s\S]*?grid-template-columns:\s*1fr;/u,
  );
  assert.match(
    galleryStepSource,
    /@media \(max-width: 900px\)[\s\S]*?\.role-grid,[\s\S]*?grid-template-columns:\s*1fr;/u,
  );
  assert.match(
    editorStyles,
    /@mixin mobile-manager-layout[\s\S]*?\.story-editor-heading\s*\{[\s\S]*?flex-direction:\s*column;/u,
  );
  assert.match(
    editorStyles,
    /@mixin mobile-manager-layout[\s\S]*?\.story-section-actions button\s*\{[\s\S]*?min-height:\s*40px;/u,
  );
  assert.match(editorStyles, /\.manager-root\.force-mobile-layout\s*\{[\s\S]*?@include mobile-manager-layout\('&'\);/u);
});
