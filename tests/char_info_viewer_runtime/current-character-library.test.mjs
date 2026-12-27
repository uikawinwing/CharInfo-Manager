import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  buildCurrentCharacterViewerData,
  collectChangedAffinityNames,
  collectStatusEffects,
  trackAffinityChanges,
  collectCurrentCharacterSnapshots,
  updateInnerThoughtInbox,
} from '../../src/char_info_viewer_runtime/currentCharacterLibrary.ts';

test('当前角色姓名与 EJS 档案符号不同时仍显示已配置档案及其头像', () => {
  const snapshots = collectCurrentCharacterSnapshots({ stat_data: { 关系列表: { 'Ａ ・ Ｂ': {} } } }, {
    char_info: { profiles: { 'A-B': {} } },
    status: { externalAvatars: { partners: { 'A-B': { url: 'https://img.example/avatar.webp' } } } },
  });
  assert.equal(snapshots[0].name, 'Ａ ・ Ｂ');
  assert.equal(snapshots[0].hasProfileRecord, true);
  assert.equal(snapshots[0].avatarUrl, 'https://img.example/avatar.webp');
  const ambiguous = collectCurrentCharacterSnapshots({ stat_data: { 关系列表: { 'A B': {} } } }, {
    char_info: { profiles: { 'A-B': {}, AB: {} } },
  });
  assert.equal(ambiguous[0].hasProfileRecord, false);
});

test('当前角色资料库只读取最新消息 MVU 的关系列表', () => {
  const result = collectCurrentCharacterSnapshots(
    {
      stat_data: {
        关系列表: {
          维纳斯: { 在场: false, 种族: '神性生命', 身份: ['女神'], 等级: 99, 好感度: -12, 心里话: '别靠近我。' },
          Iris: {
            在场: true,
            种族: '星辉水母',
            身份: ['旅伴', '术士'],
            等级: 14,
            好感度: '50',
            心里话: '今天也要一起旅行。',
          },
        },
      },
    },
    {
      status: {
        externalAvatars: {
          partners: {
            Iris: { url: 'https://example.com/iris-avatar.png' },
          },
        },
      },
    },
  );

  assert.deepEqual(
    result.map(({ name, race, identity, level, inScene, affinity, innerThought }) => ({
      name,
      race,
      identity,
      level,
      inScene,
      affinity,
      innerThought,
    })),
    [
      {
        name: 'Iris',
        race: '星辉水母',
        identity: '旅伴 · 术士',
        level: '14',
        inScene: true,
        affinity: 50,
        innerThought: '今天也要一起旅行。',
      },
      {
        name: '维纳斯',
        race: '神性生命',
        identity: '女神',
        level: '99',
        inScene: false,
        affinity: -12,
        innerThought: '别靠近我。',
      },
    ],
  );
  assert.deepEqual(collectCurrentCharacterSnapshots({ 关系列表: { Iris: {} } }), []);
  assert.equal(result[0].avatarUrl, 'https://example.com/iris-avatar.png');
  assert.equal(result[1].avatarUrl, '');
});

test('只把既有角色实际发生的好感度变化标记为未读', () => {
  const previous = {
    stat_data: {
      关系列表: {
        Iris: { 好感度: 49 },
        维纳斯: { 好感度: -12 },
        已离开: { 好感度: 10 },
      },
    },
  };
  const next = {
    stat_data: {
      关系列表: {
        Iris: { 好感度: 50 },
        维纳斯: { 好感度: -12 },
        新角色: { 好感度: 0 },
      },
    },
  };

  assert.deepEqual(collectChangedAffinityNames(next, previous), ['Iris']);
  assert.deepEqual(collectChangedAffinityNames(next, null), []);
});

test('心里话信箱只收录新的非空心里话，每个角色保留最近一次更新', () => {
  const initial = new Map([['洛汐', '灯还亮着。'], ['白霜', '旧念头。']]);
  const changed = new Map([['洛汐', '潮水涨了。'], ['白霜', ''], ['云舟', '终于到了。']]);
  const empty = [];
  assert.strictEqual(updateInnerThoughtInbox(empty, null, initial), empty);
  const first = updateInnerThoughtInbox(empty, initial, changed);
  assert.deepEqual(first, [
    { name: '洛汐', text: '潮水涨了。', unread: true },
    { name: '云舟', text: '终于到了。', unread: true },
  ]);
  first.forEach(entry => { entry.unread = false; });
  assert.strictEqual(updateInnerThoughtInbox(first, changed, changed), first);
  assert.deepEqual(updateInnerThoughtInbox(first, changed, new Map([['云舟', '找到码头了。']])), [
    { name: '云舟', text: '找到码头了。', unread: true },
    { name: '洛汐', text: '潮水涨了。', unread: false },
  ]);
});

test('查看器资料保留当前快照，并把 MVU 外貌/着装字段转换为 Viewer 字段', () => {
  const nested = { 装备: { 武器: ['法杖'] } };
  const snapshot = collectCurrentCharacterSnapshots({
    stat_data: {
      关系列表: {
        Iris: {
          姓名: '错误旧名',
          种族: '星辉水母',
          在场: true,
          外貌: '银色长发',
          着装: '星辉长裙',
          ...nested,
        },
      },
    },
  })[0];

  const viewerData = buildCurrentCharacterViewerData(snapshot);
  assert.deepEqual(viewerData, {
    姓名: 'Iris',
    种族: '星辉水母',
    在场: true,
    外貌: '银色长发',
    着装: '星辉长裙',
    装备: { 武器: ['法杖'] },
    外貌特质: '银色长发',
    衣物装饰: '星辉长裙',
  });
  assert.notEqual(viewerData.装备, nested.装备);
});

test('资料库列表优先使用 avatarUrl 图片，并保留无头像时的姓名首字回退', async () => {
  const source = await readFile(new URL('../../src/char_info_viewer_runtime/RuntimeRoot.vue', import.meta.url), 'utf8');

  assert.match(source, /<img[\s\S]*v-if="character\.avatarUrl[^"]*"[\s\S]*:src="character\.avatarUrl"/);
  assert.match(source, /v-else[\s\S]*character\.name\.slice\(0,\s*1\)/);
  assert.match(source, /\.char-info-library-list-copy strong \{[^}]*font-size: 0\.94rem;[^}]*font-weight: 800;/u);
  assert.match(source, /\.char-info-library-list-copy small \{[^}]*font-size: 0\.8rem;[^}]*font-weight: 600;/u);
  assert.match(source, /\.char-info-library-presence \{[^}]*font-size: 0\.75rem;[^}]*font-weight: 750;/u);
});

test('手机当前角色列表的少量卡片保持内容高度并贴顶部排列', async () => {
  const source = await readFile(new URL('../../src/char_info_viewer_runtime/RuntimeRoot.vue', import.meta.url), 'utf8');

  assert.match(
    source,
    /@media \(max-width: 720px\)[\s\S]*?\.char-info-library-list \{[^}]*grid-auto-rows: max-content;[^}]*align-content: start;/u,
  );
  assert.match(
    source,
    /\.char-info-library-list-dialog\.force-mobile-layout \.char-info-library-list \{[^}]*grid-auto-rows: max-content;[^}]*align-content: start;/u,
  );
});

test('手机当前聊天角色导航直接显示设置，不再保留更多二级菜单', async () => {
  const source = await readFile(new URL('../../src/char_info_viewer_runtime/RuntimeRoot.vue', import.meta.url), 'utf8');

  assert.match(
    source,
    /<nav class="char-info-library-mobile-dock"[\s\S]*?aria-label="打开查看器设置"[\s\S]*?<span>设置<\/span>[\s\S]*?<\/nav>/u,
  );
  assert.doesNotMatch(source, /<span>更多<\/span>|mobileMoreOpen|more-menu/u);
});

test('角色档案编辑器的保存校验提示渲染在编辑器 iframe 内，不依赖宿主 toastr', async () => {
  const source = await readFile(new URL('../../src/char_info_profile_editor/App.vue', import.meta.url), 'utf8');

  assert.match(source, /v-if="editorNotice" class="editor-notice" role="alert" aria-live="assertive"/u);
  assert.match(source, /function showEditorNotice\(message: string\)/u);
  const fullEditor = await readFile(new URL('../../src/char_info_profile_editor/FullEditor.vue', import.meta.url), 'utf8');
  assert.match(fullEditor, /v-if="editorNotice" class="editor-notice" role="alert"/u);
  assert.doesNotMatch(fullEditor, /toastr\.warning/u);
  assert.match(fullEditor, /!profile\.characterName\.trim\(\)\) \{\s*showEditorNotice\('请先填写角色全名。'\)/u);
  assert.match(fullEditor, /!hasValidProfileMedia\.value[\s\S]*?panel\.value = 'gallery';[\s\S]*?galleryStep\.value\?\.reportMissingMedia\(\)/u);
  assert.doesNotMatch(source, /toastr\.warning/u);
});

test('当前角色库先显示基础资料，再异步逐个补远程 avatarThumbnail', async () => {
  const source = await readFile(new URL('../../src/char_info_viewer_runtime/runtime.ts', import.meta.url), 'utf8');
  const baseRenderIndex = source.indexOf('library.characters = baseCharacters;');
  const remoteResolveIndex = source.indexOf('void Promise.all(', baseRenderIndex);

  assert.notEqual(baseRenderIndex, -1);
  assert.notEqual(remoteResolveIndex, -1);
  assert.ok(baseRenderIndex < remoteResolveIndex);
  assert.match(source, /const snapshotRevision = library\.revision/u);
  assert.match(source, /library\.revision !== snapshotRevision/u);
  assert.match(source, /const avatarUrl = presentation\?\.avatarUrl \|\| generated/u);
});

test('手动刷新会重读变量并强制重挂当前 CharInfo floors', async () => {
  const source = await readFile(new URL('../../src/char_info_viewer_runtime/runtime.ts', import.meta.url), 'utf8');
  const rootSource = await readFile(new URL('../../src/char_info_viewer_runtime/RuntimeRoot.vue', import.meta.url), 'utf8');

  assert.match(source, /const forceRefreshCharInfo = async \(\) => \{/);
  assert.match(source, /await refreshLibrary\(\)/);
  assert.match(source, /visualRevision: 0/);
  assert.match(source, /state\.visualRevision \+= 1/);
  assert.match(source, /const messageIds = Array\.from\(activeFloorIds\)/);
  assert.match(source, /removeMessage\(messageId\)/);
  assert.match(source, /renderMessage\(messageId, 'force-refresh'\)/);
  assert.match(rootSource, /:key="`\$\{card\.renderKey\}:\$\{state\.visualRevision\}`"/u);
  assert.match(source, /onRefreshLibrary: \(\) => void forceRefreshCharInfo\(\)/);
});

test('角色档案编辑器即时写入当前 draft 时强校验 CharInfo、状态栏相簿与头像，并复用同一 Force Refresh callback', async () => {
  const runtimeSource = await readFile(new URL('../../src/char_info_viewer_runtime/runtime.ts', import.meta.url), 'utf8');
  const overlaySource = await readFile(new URL('../../src/char_info_profile_editor/overlay.ts', import.meta.url), 'utf8');
  const appSource = await readFile(new URL('../../src/char_info_profile_editor/App.vue', import.meta.url), 'utf8');

  assert.match(runtimeSource, /onForceRefresh: forceRefreshCharInfo/);
  assert.match(overlaySource, /onForceRefresh: options\.onForceRefresh/);
  assert.match(appSource, /const canApplyCurrentProfile = computed/u);
  assert.match(appSource, /applyCurrentProfileToCurrentChat/u);
  assert.match(appSource, /normalizeProfile\(incoming \?\? toFullSerializableProfile\(\)\)/u);
  assert.match(appSource, /buildManagedEjsBlock\(currentProfile\)/u);
  assert.match(appSource, /const appliedStatusGalleryImages = readStatusGallerySnapshotFromCurrentChat\(currentProfile\.characterName\)/u);
  assert.match(appSource, /JSON\.stringify\(appliedRecord\.gallery \?\? null\) !== JSON\.stringify\(expectedGallery\)/u);
  assert.match(appSource, /status\.externalGalleries 中的状态栏相簿没有正确写入/u);
  assert.match(appSource, /status\.externalAvatars 中的状态栏头像没有正确写入/u);
  assert.match(appSource, /showEditorNotice/u);
  assert.match(appSource, /视频或无法识别为图片的媒体未同步到状态栏/u);
  assert.doesNotMatch(appSource, /状态栏相簿目前仅支援/u);
  assert.match(appSource, /await props\.onForceRefresh\?\.\(\)/);
  assert.match(appSource, /保存并立即生效/u);
  assert.match(appSource, /世界书中的保存内容不会丢失/u);
});

test('世界书角色库与当前聊天角色库共用角色档案编辑器入口与返回回调', async () => {
  const runtimeSource = await readFile(new URL('../../src/char_info_viewer_runtime/runtime.ts', import.meta.url), 'utf8');
  const overlaySource = await readFile(new URL('../../src/char_info_profile_editor/overlay.ts', import.meta.url), 'utf8');
  const appSource = await readFile(new URL('../../src/char_info_profile_editor/App.vue', import.meta.url), 'utf8');

  assert.match(runtimeSource, /onReturnToLibrary: \(\) => \{[\s\S]*?closeProfileEditor\(\);[\s\S]*?openWorldbookLibrary\(\);/u);
  assert.match(runtimeSource, /initialCharacterName: name[\s\S]*?onReturnToLibrary: \(\) => \{[\s\S]*?openLibraryCharacter\(name\);/u);
  assert.match(overlaySource, /initialCharacterName: options\.initialCharacterName/u);
  assert.match(overlaySource, /onReturnToLibrary: options\.onReturnToLibrary/u);
  assert.match(appSource, /v-if="modeSelection && props\.onReturnToLibrary"/u);
  assert.match(appSource, /← 返回角色资料库/u);
});

test('动态以首次快照为基准，刷新保留最近一次真实变化，缺值和换聊天不产生差值', () => {
  const snapshot = affinity => collectCurrentCharacterSnapshots({ stat_data: { 关系列表: { 洛汐: { 好感度: affinity } } } });
  const initial = snapshot(0);
  trackAffinityChanges(initial, [], 1);
  assert.equal(initial[0].affinityChange, undefined);
  const next = snapshot(3);
  trackAffinityChanges(next, initial, 2);
  const refresh = snapshot(3);
  trackAffinityChanges(refresh, next, 3);
  assert.deepEqual(refresh[0].affinityChange, { from: 0, messageId: 2 });
  const lower = snapshot(-1);
  trackAffinityChanges(lower, refresh, 4);
  assert.deepEqual(lower[0].affinityChange, { from: 3, messageId: 4 });
  const unknown = snapshot(null);
  trackAffinityChanges(unknown, lower, 5);
  assert.equal(unknown[0].affinityChange, undefined);
});

test('动态保留增减益、层数、持续时间和来源', () => {
  assert.deepEqual(collectStatusEffects({ 状态效果: { 潮息: { 类型: '增益', 层数: 2, 剩余时间: '3 回合', 来源: '屏障', 效果: '减伤' }, 无效: null } }),
    [{ name: '潮息', type: '增益', stacks: 2, duration: '3 回合', source: '屏障', description: '减伤' }]);
});
