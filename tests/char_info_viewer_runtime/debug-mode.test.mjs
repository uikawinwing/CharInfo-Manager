import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const webEntry = readFileSync(new URL('../../src/char_info_profile_editor/web/main.ts', import.meta.url), 'utf8');
const fullEditor = readFileSync(new URL('../../src/char_info_profile_editor/FullEditor.vue', import.meta.url), 'utf8');
const runtimeRoot = readFileSync(new URL('../../src/char_info_viewer_runtime/RuntimeRoot.vue', import.meta.url), 'utf8');
const runtime = readFileSync(new URL('../../src/char_info_viewer_runtime/runtime.ts', import.meta.url), 'utf8');
const viewerApp = readFileSync(new URL('../../src/char_info_viewer/App.vue', import.meta.url), 'utf8');
const sheet = readFileSync(
  new URL('../../src/char_info_viewer/components/illustrated/default/IllustratedDefaultSheet.vue', import.meta.url),
  'utf8',
);
const portraitCore = readFileSync(
  new URL('../../src/char_info_viewer/components/illustrated/core/useIllustratedPortrait.ts', import.meta.url),
  'utf8',
);
const overlay = readFileSync(new URL('../../src/char_info_profile_editor/overlay.ts', import.meta.url), 'utf8');
const viewerDefaults = readFileSync(new URL('../../src/char_info_shared/viewerUiDefaults.ts', import.meta.url), 'utf8');
const profileEditorApp = readFileSync(new URL('../../src/char_info_profile_editor/App.vue', import.meta.url), 'utf8');
const profileEditorGallery = readFileSync(
  new URL('../../src/char_info_profile_editor/components/GalleryStep.vue', import.meta.url),
  'utf8',
);

test('Debug 模式从运行时设置传入 Viewer 与 Profile Editor，并默认不输出日志', () => {
  assert.match(runtimeRoot, /v-model="debugEnabledDraft"[\s\S]*?@change="applySettings"/u);
  assert.match(runtimeRoot, /:debug-enabled="state\.settings\.debugEnabled"/u);
  assert.match(runtime, /state\.settings\.debugEnabled = nextSettings\.debugEnabled/u);
  assert.match(runtime, /debugEnabled: state\.settings\.debugEnabled/u);
  assert.match(overlay, /debugEnabled: options\.debugEnabled \?\? DEFAULT_VIEWER_DEBUG_ENABLED/u);
  assert.match(viewerDefaults, /DEFAULT_VIEWER_DEBUG_ENABLED = false/u);
  assert.match(viewerApp, /debugEnabled\?: boolean/u);
  assert.match(viewerApp, /:debug-enabled="props\.debugEnabled"/u);
  assert.match(portraitCore, /if \(!readDebugEnabled\(\)\) return;[\s\S]*?\[CharInfo\]\[ImageFallback\]\[Viewer\]/u);
  assert.match(sheet, /useIllustratedPortrait\(\{[\s\S]*?debugEnabled: \(\) => props\.debugEnabled/u);
  assert.doesNotMatch(sheet, /\[CharInfo\]\[ImageFallback\]\[Viewer\]/u);
  assert.match(profileEditorApp, /debugEnabled: props\.debugEnabled/u);
  assert.match(webEntry, /debugEnabled: session\?\.debugEnabled/u);
  assert.match(fullEditor, /:debug-enabled="props\.debugEnabled"/u);
  assert.match(profileEditorGallery, /if \(!props\.debugEnabled\) return;[\s\S]*?\[CharInfo\]\[ImageFallback\]\[ProfileEditor\]/u);
});

test('Debug 日志覆盖尝试、失败、超时、切换、成功与全部失败', () => {
  for (const event of ['try', 'error', 'timeout', 'fallback', 'loaded', 'all_failed', 'retry']) {
    assert.match(portraitCore, new RegExp(`debugPortraitFallback\\('${event}'`, 'u'));
  }
  for (const event of ['try', 'error', 'timeout', 'fallback', 'loaded', 'all_failed']) {
    assert.match(profileEditorGallery, new RegExp(`debugGalleryPreview\\(image, '${event}'`, 'u'));
  }
});
