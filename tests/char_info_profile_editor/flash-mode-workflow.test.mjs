import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const editorStyles = readFileSync(new URL('../../src/char_info_profile_editor/editor.scss', import.meta.url), 'utf8');
const fullEditor = readFileSync(new URL('../../src/char_info_profile_editor/FullEditor.vue', import.meta.url), 'utf8');
const runtimeRootSource = readFileSync(new URL('../../src/char_info_viewer_runtime/RuntimeRoot.vue', import.meta.url), 'utf8');
const runtimeSource = readFileSync(new URL('../../src/char_info_viewer_runtime/runtime.ts', import.meta.url), 'utf8');
const overlaySource = readFileSync(new URL('../../src/char_info_profile_editor/overlay.ts', import.meta.url), 'utf8');
const profileEditorSource = readFileSync(new URL('../../src/char_info_profile_editor/App.vue', import.meta.url), 'utf8');

test('两个角色资料库入口都进入同一个角色档案编辑器，并保留快速建立与完整编辑两条路径', () => {
  assert.match(runtimeRootSource, /selectedCharacter\.hasProfileRecord \? '编辑档案' : '添加档案'/u);
  assert.match(runtimeRootSource, /props\.onEditCurrentChatCharacterProfile\(selectedCharacter\.name\)/u);
  assert.match(runtimeSource, /editWorldbookCharacter[\s\S]*?openProfileEditor\(\{[\s\S]*?worldbookName,[\s\S]*?entryUid,/u);
  assert.match(runtimeSource, /editCurrentChatCharacterProfile[\s\S]*?openProfileEditor\(\{[\s\S]*?initialCharacterName: name/u);
  assert.match(overlaySource, /initialCharacterName: options\.initialCharacterName/u);
  assert.match(profileEditorSource, /const editorMode = ref<EditorMode \| null>\(null\)/u);
  assert.match(profileEditorSource, /<strong>快速建立<\/strong>/u);
  assert.match(profileEditorSource, /只加一张立绘，其他设置自动完成/u);
  assert.match(profileEditorSource, /<strong>完整编辑<\/strong>/u);
  assert.match(profileEditorSource, /@click="selectEditorMode\('flash'\)"/u);
  assert.match(profileEditorSource, /@click="selectEditorMode\('pro'\)"/u);
});

test('快速建立是三步教学，只暴露角色来源、一张立绘和最终确认', () => {
  assert.ok(profileEditorSource.includes('第 {{ flashStep }} 步，共 3 步'));
  assert.ok(profileEditorSource.includes("['选择角色', '添加立绘', '确认保存']"));
  assert.match(profileEditorSource, /type="radio" name="character-source"/);
  assert.match(profileEditorSource, /从世界书找/u);
  assert.match(profileEditorSource, /当前聊天/u);
  assert.match(profileEditorSource, /直接填名/u);
  assert.match(profileEditorSource, /什么是图片直链？/u);
  assert.match(profileEditorSource, /flashSource\.value === 'manual'[\s\S]*?loadProfileFromCurrentChat\(characterName\)/u);
  assert.match(profileEditorSource, /https:\/\/example\.com\/portrait\.png/u);
  assert.match(profileEditorSource, /图床的相册页 \/ 分享页/u);
  assert.match(profileEditorSource, /现有的作者资料、配色和其他图库内容都会保留/u);
  assert.match(profileEditorSource, /function continueFlashImage\(\)[\s\S]*?flashImageReady\.value/u);
  assert.doesNotMatch(profileEditorSource, /function addFlashImage\(/u);
});

test('已知世界书或当前聊天角色时快速建立跳过找角色步骤', () => {
  assert.match(
    profileEditorSource,
    /if \(hasInitialWorldbookTarget\.value\)[\s\S]*?flashSource\.value = 'worldbook'[\s\S]*?flashStep\.value = 2/u,
  );
  assert.match(
    profileEditorSource,
    /const characterName = props\.initialCharacterName\.trim\(\);[\s\S]*?flashSource\.value = 'current-chat'[\s\S]*?loadProfileFromCurrentChat\(characterName\)[\s\S]*?flashStep\.value = 2/u,
  );
});

test('快速建立和完整编辑都支持自动保存位置，并在持久化后立即应用当前聊天', () => {
  assert.match(profileEditorSource, /async function saveFlashProfile\(\)[\s\S]*?hasSelectedWorldbookTarget\.value/u);
  assert.match(profileEditorSource, /saveFlashProfileToCurrentChatWorldbook\(value, originalVariables, originalAliases, originalPortraitFraming\)/u);
  assert.match(profileEditorSource, /normalizedProfile = result\.profile;/u);
  assert.match(profileEditorSource, /await saveProfile\(true\)/u);
  assert.match(profileEditorSource, /function continueProSource\(\)[\s\S]*?proAutoTarget\.value = true/u);
  assert.match(profileEditorSource, /async function saveHosted\(value: CharacterProfile\)[\s\S]*?saveAutomaticEntry\(normalizedProfile\)/u);
  assert.match(profileEditorSource, /await saveProfile\(false, value\)/u);
  assert.match(profileEditorSource, /const applied = await applyCurrentProfileToCurrentChat\(normalizedProfile, checkChat\)/u);
  assert.match(profileEditorSource, /保存并立即生效/u);
  assert.match(profileEditorSource, /世界书中的保存内容不会丢失/u);
});

test('完整编辑 Step 1 可从当前聊天选角色或让系统自动建立保存位置', () => {
  assert.match(profileEditorSource, /从已遇到的角色中选择/u);
  assert.match(profileEditorSource, /按名字新建或读取档案/u);
  assert.match(profileEditorSource, /await waitGlobalInitialized\('Mvu'\);\s*currentChatCharacters\.value = collectEncounteredCharacters\(Mvu\.getMvuData\(\{ type: 'message', message_id: 'latest' \}\)\)/u);
  assert.match(profileEditorSource, /function selectProSource[\s\S]*?await refreshCurrentChatCharacters\(\)/u);
  assert.match(profileEditorSource, /if \(source === 'current-chat'\) await refreshCurrentChatCharacters\(\)/u);
  assert.match(profileEditorSource, /function chooseCurrentChatCharacter\(character: EncounteredCharacterRecord\)/u);
  assert.match(profileEditorSource, /if \(source !== 'worldbook'\) \{[\s\S]*?selectedEntryUid\.value = null;[\s\S]*?selectedWorldbookName\.value = '';/u);
  assert.match(fullEditor, /function saveToEntry\(\)[\s\S]*?!hasValidProfileMedia\.value/u);
  assert.match(fullEditor, /profile\.gallery\.some\(image => image\.sources\.some\(source => isSupportedRemoteMediaUrl\(source\)\)\)/u);
  assert.match(fullEditor, /profile\.remoteGalleryUrl\?\.trim\(\) && isHttpsUrl\(profile\.remoteGalleryUrl\)/u);
  assert.match(fullEditor, /请先填写角色全名/u);
  assert.match(fullEditor, /galleryStep\.value\?\.reportMissingMedia\(\)/u);
});

test('入口和快速建立保持移动安全区，并用插图和具体操作区分两种模式', () => {
  assert.match(editorStyles, /--ci-mobile-safe-top: max\(env\(safe-area-inset-top, 0px\), 28px\);/u);
  assert.match(editorStyles, /--ci-mobile-safe-bottom: max\(env\(safe-area-inset-bottom, 0px\), 18px\);/u);
  assert.match(profileEditorSource, /<ModeIllustration quick/);
  assert.match(profileEditorSource, /<ModeIllustration \/>/);
  assert.match(profileEditorSource, /flashSource\.value = 'manual'/);
  assert.match(profileEditorSource, /<ImgbedUploadPanel\s+ref="quickPanel" quick/);
  assert.doesNotMatch(profileEditorSource, /✓ 自动刷新角色卡|我懒得找/);
  assert.match(profileEditorSource, /function scheduleFlashReturn\(\)[\s\S]*?props\.onReturnToLibrary\(\)[\s\S]*?700\);/u);
});
