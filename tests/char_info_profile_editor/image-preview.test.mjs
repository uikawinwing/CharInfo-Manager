import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { normalizePortraitMediaUrlForBrowser } from '../../src/char_info_viewer/services/imageUrl.ts';

test('管理器预览保留 Catbox 静态图片原始 URL，避免绕过浏览器缓存', () => {
  const originalUrl = 'https://files.catbox.moe/nx2kd6.png';
  const previewUrl = normalizePortraitMediaUrlForBrowser(originalUrl)?.url ?? '';

  assert.equal(previewUrl, originalUrl);
});

test('管理器预览保留动态图片与其他图床的原始地址', () => {
  const animatedUrl = 'https://files.catbox.moe/animated.webp';
  const otherHostUrl = 'https://i.ibb.co/example/portrait.png';

  assert.equal(normalizePortraitMediaUrlForBrowser(animatedUrl)?.url, animatedUrl);
  assert.equal(normalizePortraitMediaUrlForBrowser(otherHostUrl)?.url, otherHostUrl);
});

test('管理器 WebM 默认暂停，只在 hover 或触屏操作时播放，并保证单实例播放', () => {
  const galleryStepSource = readFileSync(
    new URL('../../src/char_info_profile_editor/components/GalleryStep.vue', import.meta.url),
    'utf8',
  );

  assert.match(galleryStepSource, /normalizePortraitMediaUrlForBrowser\(value\)/);
  assert.match(galleryStepSource, /resolveGalleryPreviewMedia\(image\)/);
  assert.match(galleryStepSource, /<video[\s\S]*v-if="galleryPreviewMediaKind\(image\) === 'video'"[\s\S]*muted[\s\S]*loop[\s\S]*playsinline[\s\S]*preload="metadata"/u);
  assert.match(galleryStepSource, /video::-webkit-media-controls-overlay-play-button[\s\S]*?display: none !important/u);
  assert.match(galleryStepSource, /video::-webkit-media-controls-start-playback-button[\s\S]*?display: none !important/u);
  assert.match(galleryStepSource, /class="gallery-media-kind" aria-hidden="true">▶<\/span>/u);
  assert.match(galleryStepSource, /\.gallery-media-kind \{[^}]*top: 6px;[^}]*right: 6px;[^}]*width: 20px;[^}]*height: 20px;/u);
  assert.doesNotMatch(galleryStepSource, /\n\s+autoplay\s*\n/u);
  assert.match(galleryStepSource, /@pointerenter="onGalleryVideoPointerEnter\(image, \$event\)"/u);
  assert.match(galleryStepSource, /@pointerup="onGalleryVideoPointerUp\(image, \$event\)"/u);
  assert.match(galleryStepSource, /function pauseOtherGalleryVideos\(exceptImageId: number\)[\s\S]*?element\.pause\(\)/u);
  assert.match(galleryStepSource, /function playGalleryVideo\(image: EditableGalleryImage\)[\s\S]*?pauseOtherGalleryVideos\(image\.id\)[\s\S]*?element\.play\(\)/u);
  const observerBlock = galleryStepSource.slice(
    galleryStepSource.indexOf('function initializeGalleryPreviewObserver()'),
    galleryStepSource.indexOf('onMounted(initializeGalleryPreviewObserver)'),
  );
  assert.doesNotMatch(observerBlock, /playGalleryVideo|\.play\(/u);
  assert.match(observerBlock, /pauseGalleryVideo\(imageId\)/u);
  assert.match(galleryStepSource, /@loadeddata="onGalleryPreviewLoad\(image\)"/);
  assert.match(galleryStepSource, /@load="onGalleryPreviewLoad\(image\)"/);
  assert.match(galleryStepSource, /@error="onGalleryPreviewError\(image\)"/);
  assert.match(galleryStepSource, /nextMediaSourceIndex\(fromIndex, sources\.length\)/);
  assert.match(galleryStepSource, /@click="moveImageSource\(image, sourceIndex, -1\)"/);
  assert.match(galleryStepSource, /@click="moveImageSource\(image, sourceIndex, 1\)"/);
  assert.match(galleryStepSource, /\[CharInfo\]\[ImageFallback\]\[ProfileEditor\]/);
});

test('视频主立绘不会被写成头像，角色档案编辑器会继续使用可用静态图片', () => {
  const galleryStepSource = readFileSync(
    new URL('../../src/char_info_profile_editor/components/GalleryStep.vue', import.meta.url),
    'utf8',
  );
  const galleryEditorSource = readFileSync(
    new URL('../../src/char_info_profile_editor/galleryEditor.ts', import.meta.url),
    'utf8',
  );

  assert.match(galleryEditorSource, /function preferredStaticImageUrl[\s\S]*?media\?\.kind === 'image'/u);
  assert.match(galleryStepSource, /只列出静态图片；视频不会写入状态栏头像/u);
  assert.match(
    galleryStepSource,
    /if \(avatarMedia\?\.kind === 'video'\)[\s\S]*?firstStaticImage\(gallery\.value\)[\s\S]*?emit\('update:avatarUrl', preferredStaticImageUrl\(fallback\)\)/u,
  );
});

test('角色档案编辑器在初始化资料前先建立编辑器状态', () => {
  const appSource = readFileSync(new URL('../../src/char_info_profile_editor/App.vue', import.meta.url), 'utf8');
  const profileInitialization = appSource.indexOf(
    'const profile = reactive<EditableProfile>(toEditableProfile(createEmptyProfile()));',
  );
  const fullEditor = readFileSync(new URL('../../src/char_info_profile_editor/FullEditor.vue', import.meta.url), 'utf8');
  const webInitialization = fullEditor.indexOf('const profile = reactive<EditableProfile>(toEditableProfile(createEmptyProfile()));');
  for (const declaration of ['const customizeColors = ref(false);', 'const saving = ref(false);', 'let nextImageId = 1;']) {
    const index = fullEditor.indexOf(declaration);
    assert.ok(index >= 0 && index < webInitialization, `完整编辑的状态应先于档案初始化：${declaration}`);
  }
  const requiredDeclarations = [
    "const editing = ref(false);",
    'const saving = ref(false);',
    'const applyingSavedProfile = ref(false);',
    "const saveState = ref<'idle' | 'success' | 'error'>('idle');",
    "const saveMessage = ref('选择世界书条目后即可写入。');",
    'let nextImageId = 1;',
  ];

  for (const declaration of requiredDeclarations) {
    const declarationIndex = appSource.indexOf(declaration);
    assert.notEqual(declarationIndex, -1, `缺少 角色档案编辑器状态：${declaration}`);
    assert.ok(declarationIndex < profileInitialization, `${declaration} 必须在创建初始资料前完成初始化`);
  }
});

test('Viewer 玩家角色封面依次尝试备用图床，全部失败后显示占位', () => {
  const librarySource = readFileSync(
    new URL('../../src/char_info_viewer_runtime/WorldbookCharacterLibrary.vue', import.meta.url),
    'utf8',
  );

  assert.match(librarySource, /:src="coverUrl\(character\)"/u);
  assert.match(librarySource, /@error="advanceCover\(character\)"/u);
  assert.match(librarySource, /coverIndexes\[character\.key\] = \(coverIndexes\[character\.key\] \?\? 0\) \+ 1/u);
  assert.match(librarySource, /return imageSources\(character\)\[coverIndexes\[character\.key\] \?\? 0\] \?\? ''/u);
});

test('世界书紧凑列表使用 libraryThumbnail，图片卡片才使用 720px gallery thumbnail', () => {
  const librarySource = readFileSync(
    new URL('../../src/char_info_viewer_runtime/WorldbookCharacterLibrary.vue', import.meta.url),
    'utf8',
  );

  assert.match(librarySource, /layout\.value === 'cards'/u);
  assert.match(librarySource, /remote\.coverUrl,[\s\S]*remote\.libraryThumbnailUrl,[\s\S]*remote\.avatarUrl/u);
  assert.match(librarySource, /: \[remote\.libraryThumbnailUrl, remote\.avatarUrl\]/u);
  assert.match(librarySource, /image\.thumbnail \?\? ''/u);
  assert.match(librarySource, /media\?\.kind === 'image' \? \[media\.url\] : \[\]/u);
});

test('世界书远程图库预览限制为六并发，不再一次打出全部角色请求', () => {
  const librarySource = readFileSync(
    new URL('../../src/char_info_viewer_runtime/WorldbookCharacterLibrary.vue', import.meta.url),
    'utf8',
  );

  assert.match(librarySource, /const REMOTE_PREVIEW_CONCURRENCY = 6/u);
  assert.match(librarySource, /Math\.min\(REMOTE_PREVIEW_CONCURRENCY, loaded\.length\)/u);
  assert.match(librarySource, /Array\.from\(\{ length: workerCount \}, \(\) => worker\(\)\)/u);
  assert.match(librarySource, /loadRemotePresentations\(loadedSources, revision\)/u);
  assert.match(librarySource, /onBeforeUnmount\(\(\) => \{\s*entriesLoadRevision \+= 1;/u);
});

test('世界书角色库保留紧凑列表与自适应图片卡片', () => {
  const librarySource = readFileSync(
    new URL('../../src/char_info_viewer_runtime/WorldbookCharacterLibrary.vue', import.meta.url),
    'utf8',
  );

  assert.match(librarySource, /const layout = ref<'list' \| 'cards'>\('list'\)/u);
  assert.match(librarySource, /图片卡片/u);
  assert.match(librarySource, /loading="lazy"/u);
  assert.match(librarySource, /\.character-library-grid\.image-card-view \{[^}]*grid-template-columns: repeat\(auto-fill/u);
  assert.match(librarySource, /\.character-library-grid\.list-view \{ grid-template-columns: minmax\(0, 1fr\);/u);
});

test('相册步骤保留外部图床快捷入口，并提供独立的 ImgBed 上传入口', () => {
  const galleryStepSource = readFileSync(
    new URL('../../src/char_info_profile_editor/components/GalleryStep.vue', import.meta.url),
    'utf8',
  );

  assert.match(galleryStepSource, /href="https:\/\/catbox\.moe\/"/);
  assert.match(galleryStepSource, /href="https:\/\/imgbb\.com\/"/);
  assert.match(galleryStepSource, /target="_blank"\s+rel="noopener noreferrer"/);
  assert.match(galleryStepSource, /粘贴能直接打开图片的 URL/u);
  assert.match(galleryStepSource, /粘贴图片链接/u);
  assert.match(galleryStepSource, /上传本地图片/u);
  assert.match(galleryStepSource, /去网站管理全部图库/u);
  assert.match(galleryStepSource, /<ImgbedUploadPanel\b/u);
});

test('相册步骤兼容宿主 Vue，并移除旧独立扩展图库 UI', () => {
  const galleryStepSource = readFileSync(
    new URL('../../src/char_info_profile_editor/components/GalleryStep.vue', import.meta.url),
    'utf8',
  );

  assert.doesNotMatch(galleryStepSource, /defineModel/u);
  assert.match(galleryStepSource, /gallery: EditableGalleryImage\[\]/u);
  assert.match(galleryStepSource, /'update:gallery': \[value: EditableGalleryImage\[\]\]/u);
  assert.match(galleryStepSource, /get: \(\) => props\.gallery/u);
  assert.doesNotMatch(galleryStepSource, /使用独立扩展图库|useExtendedGallery|isExtendedGalleryImage|storage-pill/u);
});
