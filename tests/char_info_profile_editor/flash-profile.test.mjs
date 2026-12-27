import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const {
  buildFlashWorldbookEntry,
  flashEntryName,
  readFlashProfileFromChatVariables,
  saveFlashProfileToCurrentChatWorldbook,
} = require('../../src/char_info_profile_editor/flashProfile.ts');
const { extractManagedEjsBlock } = require('../../src/char_info_shared/characterProfile.ts');

test('忽略符号打开已有档案时沿用保存姓名和图库，冲突时不任选档案', () => {
  const variables = {
    char_info: { profiles: { '伊莉丝·洛蕾塔': { gallery: [{ title: '原立绘', sources: ['https://img.example/iris.webp'] }] } } },
    stat_data: { 关系列表: { '伊莉丝 ・ 洛蕾塔': { 种族: '人类' } } },
  };
  const before = JSON.stringify(variables);
  const profile = readFlashProfileFromChatVariables('伊莉丝 ・ 洛蕾塔', variables);
  assert.equal(profile.characterName, '伊莉丝·洛蕾塔');
  assert.equal(profile.gallery[0].sources[0], 'https://img.example/iris.webp');
  assert.equal(JSON.stringify(variables), before);
  const block = buildFlashWorldbookEntry(profile).content;
  assert.equal(extractManagedEjsBlock(block).profile.characterName, '伊莉丝·洛蕾塔');
  assert.equal(readFlashProfileFromChatVariables('A B', {
    char_info: { profiles: { 'A-B': {}, AB: {} } }, stat_data: { 关系列表: { 'A B': {} } },
  }), null);
});

test('快速建立保留现有 CharInfo，并只从当前聊天关系资料补安全 metadata', () => {
  const profile = readFlashProfileFromChatVariables('奥琳科・乌尔芬', {
    char_info: {
      profiles: {
        '奥琳科・乌尔芬': {
          schema_version: 2,
          cover_url: 'https://img.example/cover.webp',
          gallery: [
            {
              title: '雪地立绘',
              sources: ['https://img.example/main.webp'],
              thumbnail: 'https://img.example/thumb.webp',
            },
          ],
        },
      },
    },
    status: {
      externalAvatars: {
        partners: {
          '奥琳科・乌尔芬': { url: 'https://img.example/avatar.webp' },
        },
      },
    },
    stat_data: {
      关系列表: {
        '奥琳科・乌尔芬': {
          性别: '女',
          种族: '狼裔',
          好感度: 88,
          在场: true,
          心里话: '不会进入角色档案',
        },
      },
    },
  });

  assert.ok(profile);
  assert.equal(profile.characterName, '奥琳科・乌尔芬');
  assert.equal(profile.avatarUrl, 'https://img.example/avatar.webp');
  assert.equal(profile.coverUrl, 'https://img.example/cover.webp');
  assert.deepEqual(profile.gallery, [
    {
      title: '雪地立绘',
      sources: ['https://img.example/main.webp'],
      thumbnail: 'https://img.example/thumb.webp',
    },
  ]);
  assert.equal(profile.metadata?.sex, '女');
  assert.equal(profile.metadata?.race, '狼裔');
  assert.equal('affinity' in profile, false);
  assert.equal('好感度' in profile, false);
  assert.equal('心里话' in (profile.metadata ?? {}), false);
});

test('只有 stat_data 关系资料的新角色也能建立可编辑草稿', () => {
  const profile = readFlashProfileFromChatVariables('新人', {
    stat_data: {
      关系列表: {
        新人: { 性别: '男', 种族: '人类', 好感度: 12, 心里话: '不要复制' },
      },
    },
  });

  assert.ok(profile);
  assert.equal(profile.characterName, '新人');
  assert.equal(profile.metadata?.sex, '男');
  assert.equal(profile.metadata?.race, '人类');
  assert.equal(profile.gallery.length, 1);
  assert.equal(profile.gallery[0].sources[0], '');
  assert.equal('好感度' in (profile.metadata ?? {}), false);
  assert.equal('心里话' in (profile.metadata ?? {}), false);
});

test('快速建立自动条目使用 DLC 角色命名与 constant 蓝灯，只保存 managed EJS', () => {
  const entry = buildFlashWorldbookEntry({
    characterName: '奥琳科・乌尔芬',
    avatarUrl: 'https://img.example/main.webp',
    coverUrl: 'https://img.example/main.webp',
    raceColor: '',
    tierColor: '',
    entranceQuote: '',
    gallery: [{ title: '主立绘', sources: ['https://img.example/main.webp'] }],
  });

  assert.equal(flashEntryName('奥琳科・乌尔芬'), '[DLC][角色][奥琳科・乌尔芬]奥琳科・乌尔芬角色档案');
  assert.equal(entry.name, '[DLC][角色][奥琳科・乌尔芬]奥琳科・乌尔芬角色档案');
  assert.deepEqual(entry.strategy, { type: 'constant' });
  assert.equal(entry.position.type, 'after_character_definition');
  assert.doesNotMatch(entry.content, /^姓名\s*:/mu);
  assert.doesNotMatch(entry.content, /好感度|在场|心里话/u);

  const managed = extractManagedEjsBlock(entry.content);
  assert.equal(managed.profile.characterName, '奥琳科・乌尔芬');
  assert.equal(managed.profile.gallery[0].sources[0], 'https://img.example/main.webp');
});

test('快速模式第一次建立条目，之后保存会更新同一条目而不是重复新增', async () => {
  let entries = [];
  let nextUid = 1;

  const previous = {
    getChatWorldbookName: globalThis.getChatWorldbookName,
    getOrCreateChatWorldbook: globalThis.getOrCreateChatWorldbook,
    getWorldbook: globalThis.getWorldbook,
    createWorldbookEntries: globalThis.createWorldbookEntries,
    updateWorldbookWith: globalThis.updateWorldbookWith,
  };

  globalThis.getChatWorldbookName = () => '当前聊天世界书';
  globalThis.getOrCreateChatWorldbook = async () => '当前聊天世界书';
  globalThis.getWorldbook = async () => entries.map(entry => ({ ...entry }));
  globalThis.createWorldbookEntries = async (_bookName, newEntries) => {
    const created = newEntries.map(entry => ({ uid: nextUid++, ...entry }));
    entries = [...entries, ...created];
    return { worldbook: entries, new_entries: created };
  };
  globalThis.updateWorldbookWith = async (_bookName, updater) => {
    entries = await updater(entries.map(entry => ({ ...entry })));
    return entries;
  };

  const makeProfile = url => ({
    characterName: '奥琳科・乌尔芬',
    avatarUrl: url,
    coverUrl: url,
    raceColor: '',
    tierColor: '',
    entranceQuote: '',
    gallery: [{ title: '主立绘', sources: [url] }],
  });

  try {
    const portraitFraming = { 'https://img.example/one.webp': { base: { x: 50, y: 10, zoom: 1.8 } } };
    const first = await saveFlashProfileToCurrentChatWorldbook({
      ...makeProfile('https://img.example/one.webp'), portraitFraming, aliases: ['奥琳科'], customVariables: { role_color: '#123456', active: false },
    });
    const sameImage = makeProfile('https://img.example/one.webp');
    const preserved = await saveFlashProfileToCurrentChatWorldbook(sameImage);
    assert.deepEqual(preserved.profile.portraitFraming, portraitFraming);
    const reset = await saveFlashProfileToCurrentChatWorldbook(sameImage, {}, [], JSON.stringify(portraitFraming));
    assert.equal(reset.profile.portraitFraming, undefined);
    entries[0].content = `正文
${entries[0].content}
后记`;
    assert.equal(first.created, true);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].uid, first.entryUid);
    entries[0].enabled = false;
    entries[0].position.order = 813;
    entries[0].content += '\n作者补写的正文';

    const second = await saveFlashProfileToCurrentChatWorldbook(makeProfile('https://img.example/two.webp'));
    assert.equal(second.created, false);
    assert.equal(second.entryUid, first.entryUid);
    assert.equal(entries[0].enabled, false);
    assert.equal(entries[0].position.order, 813);
    assert.equal(entries.length, 1);
    assert.match(entries[0].content, /^正文\n[\s\S]+\n后记\n作者补写的正文$/);
    const managed = extractManagedEjsBlock(entries[0].content);
    assert.deepEqual(managed.profile.customVariables, { role_color: '#123456', active: false });
    assert.deepEqual(managed.profile.aliases, ['奥琳科']);
    const renamed = await saveFlashProfileToCurrentChatWorldbook({
      ...makeProfile('https://img.example/two.webp'), aliases: ['小奥'],
    }, {}, ['奥琳科']);
    assert.deepEqual(renamed.profile.aliases, ['小奥']);
    assert.deepEqual(renamed.profile.customVariables, { role_color: '#123456', active: false });
    const third = await saveFlashProfileToCurrentChatWorldbook(makeProfile('https://img.example/three.webp'), { active: false });
    assert.deepEqual(third.profile.customVariables, { role_color: '#123456' });
    assert.equal(managed.profile.gallery[0].sources[0], 'https://img.example/two.webp');
    const stale = { active: false, role_color: '#111111' };
    const refreshed = await saveFlashProfileToCurrentChatWorldbook({
      ...makeProfile('https://img.example/four.webp'), customVariables: stale,
    }, stale);
    assert.deepEqual(refreshed.profile.customVariables, { role_color: '#123456' });
    assert.deepEqual(refreshed.profile.aliases, ['小奥']);
    const cleared = await saveFlashProfileToCurrentChatWorldbook(makeProfile('https://img.example/a.webp'), refreshed.profile.customVariables, ['小奥']);
    assert.equal(cleared.profile.aliases, undefined);
    assert.deepEqual(cleared.profile.customVariables, {});
    const repeated = await saveFlashProfileToCurrentChatWorldbook({ ...makeProfile('https://img.example/b.webp'), customVariables: stale }, stale);
    assert.deepEqual(repeated.profile.customVariables, {});
    entries[0].content = entries[0].content.replaceAll(':v3', ':v4');
    const before = structuredClone(entries);
    await assert.rejects(saveFlashProfileToCurrentChatWorldbook(makeProfile('https://img.example/four.webp')), /v4/);
    assert.deepEqual(entries, before);
  } finally {
    Object.entries(previous).forEach(([key, value]) => {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    });
  }
});


test('聊天重新打开时只载入档案管理的变量，第三方临时数据不写回世界书', () => {
  const stored = { custom_variable_keys: ['role_color', 'flag'], role_color: '#abc', flag: false, temporary: 123 };
  const profile = readFlashProfileFromChatVariables('甲', { char_info: { profiles: { 甲: stored } } });
  assert.deepEqual(profile.customVariables, { role_color: '#abc', flag: false });
});

test('快速建立从聊天重开后保留远程图库的手机版独立构图', () => {
  const framing = { 'https://img.example/a.webp': { mobile: { x: 60, y: 20, zoom: 1.3 } } };
  const stored = { gallery_pack_url: 'https://img.example/gallery.json', portrait_framing: framing };
  const profile = readFlashProfileFromChatVariables('甲', { char_info: { profiles: { 甲: stored } } });
  assert.deepEqual(profile.portraitFraming, framing);
  assert.deepEqual(extractManagedEjsBlock(buildFlashWorldbookEntry(profile).content).profile.portraitFraming, framing);
});

test('通过旧版自定义别名打开时沿用原名，保留其他 v3 变量且不再重复写入 aliases', () => {
  const stored = { schema_version: 3, custom_variable_keys: ['aliases', 'flag'], aliases: ['小雪'], flag: false };
  const value = readFlashProfileFromChatVariables('小雪', { char_info: { profiles: { 傲雪: stored } } });
  assert.equal(value.characterName, '傲雪');
  assert.deepEqual(value.aliases, ['小雪']);
  assert.deepEqual(value.customVariables, { flag: false });
});

test('旧聊天中无法迁移的同名变量会阻止覆盖，不静默过滤', () => {
  const stored = { schema_version: 3, custom_variable_keys: ['aliases'], aliases: '旧数据', gallery: [{ sources: ['https://img.example/a.webp'] }] };
  const value = readFlashProfileFromChatVariables('傲雪', { char_info: { profiles: { 傲雪: stored } } });
  assert.equal(value.customVariables.aliases, '旧数据');
  assert.throws(() => buildFlashWorldbookEntry(value), /保留字段/);
});

test('按别名重开带有 pre040 样式变量的 v3 聊天，不会与内置设置重复写入', () => {
  const stored = { schema_version: 3, aliases: ['小雪'], flagStyle: 'arch', emblem: 'tree', custom_inkcolor: '#6242AC',
    role_color: '#abc', custom_variable_keys: ['flagStyle', 'custom_inkcolor', 'emblem', 'role_color'] };
  const read = readFlashProfileFromChatVariables('小雪', { char_info: { profiles: { 傲雪: stored } } });
  assert.equal(read.characterName, '傲雪');
  assert.equal(read.flagStyle, 'arch');
  assert.equal(read.emblem, 'tree');
  assert.equal(read.inkColor, '#6242AC');
  assert.deepEqual(read.customVariables, { role_color: '#abc' });
});
