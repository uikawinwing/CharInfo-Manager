const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { parseCharacterYaml } = require('../../src/char_info_viewer/services/yamlParser.ts');
const {
  importToMvuVariables,
  mergeCharacterIntoMvuData,
  saveToChatWorldbook,
} = require('../../src/char_info_viewer/services/importService.ts');

test('保存到聊天变量时把 YAML flow mapping 标签还原为可读文本', () => {
  const parsed = parseCharacterYaml([
    '姓名: 测试角色',
    '装备:',
    '  - 名称: 测试长剑',
    '    标签: [攻击: 380, 稀有]',
  ].join('\n'));

  assert.equal(parsed.success, true);
  const variables = {};
  mergeCharacterIntoMvuData(parsed.data, variables);

  assert.deepEqual(
    variables.stat_data.关系列表.测试角色.装备.测试长剑.标签,
    ['攻击: 380', '稀有'],
  );
});

function mockChat(t) {
  const context = { chat: 'A', floor: 7, swipe: 0 };
  for (const [key, value] of Object.entries({
    SillyTavern: { characterId: 'card', getCurrentChatId: () => context.chat },
    getLastMessageId: () => context.floor,
    getChatMessages: () => [{ swipe_id: context.swipe }],
    _: require('lodash'),
  })) {
    const original = global[key];
    global[key] = value;
    t.after(() => { if (original === undefined) delete global[key]; else global[key] = original; });
  }
  return context;
}

test('MVU 写入 Promise 卡住但数据已可读回时仍结束保存状态', async t => {
  mockChat(t);
  const previousMvu = global.Mvu;
  const previousWaitGlobalInitialized = global.waitGlobalInitialized;
  let variables = {};

  global.waitGlobalInitialized = async () => {};
  global.Mvu = {
    getMvuData: () => variables,
    replaceMvuData: next => {
      variables = structuredClone(next);
      return new Promise(() => {});
    },
  };

  try {
    await Promise.race([
      importToMvuVariables({ 姓名: '测试角色' }, { type: 'message', message_id: 7 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('保存状态没有随读回成功结束')), 500)),
    ]);
  } finally {
    if (previousMvu === undefined) delete global.Mvu;
    else global.Mvu = previousMvu;
    if (previousWaitGlobalInitialized === undefined) delete global.waitGlobalInitialized;
    else global.waitGlobalInitialized = previousWaitGlobalInitialized;
  }

  assert.ok(variables.stat_data.关系列表.测试角色);
});

test('初始化期间换聊天、翻页或收到新楼层均不写入', async t => {
  const ctx = mockChat(t);
  for (const [key, changed] of Object.entries({ chat: 'B', swipe: 1, floor: 8 })) {
    const old = ctx[key];
    global.waitGlobalInitialized = async () => { ctx[key] = changed; };
    try {
      await assert.rejects(importToMvuVariables({ 姓名: '测试角色' }, { type: 'message', message_id: 7 }), /已变化/);
    } finally {
      ctx[key] = old;
      delete global.waitGlobalInitialized;
    }
  }
});

test('旧角色改等级未落盘时不能报告成功，也不原地改宿主数据', async t => {
  mockChat(t);
  const original = { stat_data: { 关系列表: { 'A.B': { 等级: 1 } } } };
  global.waitGlobalInitialized = async () => {};
  global.Mvu = {
    getMvuData: () => original,
    replaceMvuData: () => new Promise((_, reject) => setTimeout(() => reject(Error('写入失败')), 5)),
  };
  try {
    await assert.rejects(importToMvuVariables({ 姓名: 'A.B', 等级: 7 }, { type: 'message', message_id: 7 }), /写入失败/);
    assert.equal(original.stat_data.关系列表['A.B'].等级, 1);
  } finally {
    delete global.waitGlobalInitialized;
    delete global.Mvu;
  }
});

test('保存到聊天世界书时只写 YAML 正文，不保留 char_info wrapper', async t => {
  mockChat(t);
  const previousWindow = global.window;
  let createdEntries = null;

  global.window = {
    TavernHelper: {
      getChatWorldbookName: async () => '测试聊天世界书',
      getOrCreateChatWorldbook: async () => '测试聊天世界书',
      createWorldbookEntries: async (_bookName, entries) => {
        createdEntries = entries;
        return { ok: true };
      },
    },
  };

  try {
    await saveToChatWorldbook(
      { 姓名: '测试角色' },
      '<char_info>\n姓名: 测试角色\n等级: 3\n</char_info>',
    );
  } finally {
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
  }

  assert.ok(createdEntries);
  assert.equal(createdEntries.length, 1);
  assert.equal(createdEntries[0].content, '---\n姓名: 测试角色\n等级: 3');
  assert.doesNotMatch(createdEntries[0].content, /<\/?char_info>/i);
});

test('世界书写入 Promise 卡住但条目已可读回时仍结束保存状态', async t => {
  mockChat(t);
  const previousWindow = global.window;
  let entries = [];

  global.window = {
    TavernHelper: {
      getChatWorldbookName: async () => '测试聊天世界书',
      getOrCreateChatWorldbook: async () => '测试聊天世界书',
      createWorldbookEntries: async (_bookName, newEntries) => {
        entries = newEntries;
        return new Promise(() => {});
      },
      getWorldbook: async () => entries,
    },
  };

  try {
    const result = await Promise.race([
      saveToChatWorldbook({ 姓名: '测试角色' }, '姓名: 测试角色'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('世界书保存状态没有随读回成功结束')), 500)),
    ]);
    assert.equal(result.apiResult, 'verified-by-readback');
  } finally {
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
  }
});

test('世界书已有同名同文条目，新建失败不能由旧条目冒充成功', async t => {
  mockChat(t);
  const previousWindow = global.window;
  global.window = { TavernHelper: {
    getChatWorldbookName: () => '聊天书',
    getOrCreateChatWorldbook: () => '聊天书',
    getWorldbook: async () => [{ name: '测试角色', content: '---\n姓名: 测试角色' }],
    createWorldbookEntries: () => new Promise((_, reject) => setTimeout(() => reject(Error('拒绝写入')), 5)),
  } };
  try {
    await assert.rejects(saveToChatWorldbook({ 姓名: '测试角色' }, '姓名: 测试角色'), /拒绝写入/);
  } finally {
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
  }
});

test('Viewer Save 状态跟随真实保存结果，不再使用宿主页顶部 popup', () => {
  const repoRoot = path.resolve(__dirname, '../..');
  const appSource = fs.readFileSync(path.join(repoRoot, 'src/char_info_viewer/App.vue'), 'utf8');
  const defaultSheetSource = fs.readFileSync(
    path.join(repoRoot, 'src/char_info_viewer/components/DefaultCharacterSheet.vue'),
    'utf8',
  );
  const illustratedSource = fs.readFileSync(
    path.join(repoRoot, 'src/char_info_viewer/components/illustrated/default/IllustratedDefaultSheet.vue'),
    'utf8',
  );
  const illustratedNavSource = fs.readFileSync(
    path.join(repoRoot, 'src/char_info_viewer/components/illustrated/default/IllustratedTabNav.vue'),
    'utf8',
  );
  const runtimeRootSource = fs.readFileSync(path.join(repoRoot, 'src/char_info_viewer_runtime/RuntimeRoot.vue'), 'utf8');
  const runtimeSource = fs.readFileSync(path.join(repoRoot, 'src/char_info_viewer_runtime/runtime.ts'), 'utf8');
  const saveUiSource = fs.readFileSync(path.join(repoRoot, 'src/char_info_shared/viewerSaveUi.ts'), 'utf8');

  assert.match(defaultSheetSource, /VIEWER_IMPORT_MVU_LABEL/u);
  assert.match(illustratedSource, /VIEWER_IMPORT_MVU_LABEL/u);
  assert.match(saveUiSource, /VIEWER_IMPORT_MVU_LABEL = '导入至\[最新消息楼层\]变量'/u);
  assert.match(saveUiSource, /VIEWER_IMPORT_WORLDBOOK_LABEL = '导入到聊天世界书'/u);
  assert.match(appSource, /message_id:\s*Math\.max\(0,\s*getLastMessageId\(\)\)/u);
  assert.doesNotMatch(appSource, /message_id:\s*props\.messageId/u);
  assert.doesNotMatch(appSource, /导入到角色状态/u);
  assert.doesNotMatch(illustratedSource, /导入到角色状态/u);
  assert.match(appSource, /target:\s*'chat-variable'[\s\S]*phase:\s*'pending'/u);
  assert.match(appSource, /target:\s*'chat-variable'[\s\S]*phase:\s*'success'/u);
  assert.match(appSource, /target:\s*'worldbook'[\s\S]*phase:\s*'pending'/u);
  assert.match(appSource, /target:\s*'worldbook'[\s\S]*phase:\s*'success'/u);
  assert.match(runtimeRootSource, /:save-state="state\.saveStateByCard\[card\.saveKey\]"/u);
  assert.match(runtimeRootSource, /saveFeedbackHandler\(card\.saveKey, feedback\)/u);
  assert.match(runtimeSource, /saveKey: `\$\{chatRevision\}:\$\{card\.renderKey\}`/u);
  assert.doesNotMatch(runtimeRootSource, /char-info-save-notice|state\.saveNotice/u);
  assert.match(runtimeSource, /state\.saveStateByCard\[cardKey\] = \{ phase \}/u);
  assert.doesNotMatch(runtimeSource, /保存中…|✓ 已保存|保存失败/u);
  assert.doesNotMatch(runtimeSource, /completePendingChatVariableSave|pendingChatVariableCards/u);
  assert.match(runtimeSource, /saveFeedbackHandler:\s*handleViewerSaveFeedback/u);
  assert.match(appSource, /localSavePhase = ref<ViewerSavePhase>\('idle'\)/u);
  assert.doesNotMatch(appSource, /importButtonText|defaultImportButtonText|flashImportButton/u);
  assert.match(illustratedNavSource, /VIEWER_SAVE_NAV_LABELS\[props\.savePhase\]/u);
  assert.doesNotMatch(illustratedNavSource, /importButtonText === '📥'/u);
});
