import assert from 'node:assert/strict';
import test from 'node:test';
import { listEntries, mergeEntry, readEntry } from '../../src/char_info_profile_editor/web/worldbookFile.ts';
import {
  buildManagedEjsBlock,
  createEmptyProfile,
  MANAGED_BLOCK_START,
} from '../../src/char_info_shared/characterProfile.ts';

function profile() {
  return { ...createEmptyProfile('傲雪'), gallery: [{ title: '主立绘', sources: ['https://example.test/snow.webp'] }] };
}

test('worldbook import lists editable keys and reads only static top-level fields', () => {
  const content = '<%_\n姓名: 错误\n_%>\n姓名： "傲雪"\n性别: 女\n种族: 精灵\n作者: 甲\n版本: 1.2\n  姓名: 乙';
  const data = {
    entries: {
      2: { content, comment: '角色' },
      5: { content: '正文', comment: '[WS][DLC][角色][傲雪]' },
      6: { content: 1 },
    },
  };
  assert.deepEqual(listEntries(data), [
    { key: '2', name: '角色' },
    { key: '5', name: '[WS][DLC][角色][傲雪]' },
  ]);
  assert.equal(readEntry(data, '2').characterName, '傲雪');
  assert.deepEqual(readEntry(data, '2').metadata, { sex: '女', race: '精灵', author: '甲', version: '1.2' });
  assert.equal(readEntry(data, '5').characterName, '傲雪');
  assert.throws(() => listEntries({ entries: [] }), /没有/);
  assert.throws(() => listEntries({}), /世界书/);
  for (const key of ['6', '7', 'constructor', '']) {
    assert.throws(() => readEntry(data, key), /条目/);
    assert.throws(() => mergeEntry(data, key, profile()), /条目/);
  }
});

for (const array of [false, true]) {
  test(`worldbook ${array ? 'array' : 'object'} roundtrip preserves unrelated JSON and never mutates input`, () => {
    const rows = [
      { uid: 45, comment: '同名', content: '不改动', extensions: { custom: 12 } },
      { uid: 80, comment: '同名', content: '@@activate\r\n姓名：傲雪\r\n其余内容  \r\n', enabled: false },
    ];
    const data = { entries: array ? rows : { ...rows }, custom: { unknown: [true, '保留'] } };
    const original = structuredClone(data);
    const added = mergeEntry(data, '1', profile());
    assert.deepEqual(data, original);
    assert.equal(Array.isArray(added.entries), array);
    assert.deepEqual(added.entries[0], rows[0]);
    assert.deepEqual(added.custom, data.custom);
    assert.deepEqual({ ...added.entries[1], content: rows[1].content }, rows[1]);
    assert.ok(added.entries[1].content.startsWith('@@activate\r\n'));
    assert.ok(added.entries[1].content.endsWith('姓名：傲雪\r\n其余内容  \r\n'));
    const updated = mergeEntry(added, '1', { ...readEntry(added, '1'), entranceQuote: '又见面了。' });
    assert.equal(updated.entries[1].content.split(MANAGED_BLOCK_START).length, 2);
    assert.equal(readEntry(updated, '1').entranceQuote, '又见面了。');
    assert.equal(readEntry(added, '1').entranceQuote, '');
  });
}

test('worldbook migrates static legacy data without executing scripts', () => {
  const content = `<%_ setLocalVar('char_info_visuals["傲雪"]', {url:'https://example.test/snow.webp'}); _%>\n原文`;
  const data = { entries: [{ content }] };
  const migrated = mergeEntry(data, '0', readEntry(data, '0'));
  assert.equal(readEntry(migrated, '0').characterName, '傲雪');
  assert.ok(!migrated.entries[0].content.includes('char_info_visuals['));
  assert.ok(migrated.entries[0].content.endsWith('原文'));
});

test('worldbook blocks malformed, duplicate, unmanaged or dynamic visual EJS on both read and save', () => {
  const block = buildManagedEjsBlock(profile());
  for (const content of [
    MANAGED_BLOCK_START,
    block + block,
    '<%_ setLocalVar("char_info.profiles", x); _%>',
    '<%_ globalThis.__worldbookCodeRan = true; setLocalVar("char_info_visuals", getDynamic()); _%>',
  ]) {
    const data = { entries: [{ content }] };
    assert.throws(() => readEntry(data, '0'));
    assert.throws(() => mergeEntry(data, '0', profile()));
    assert.equal(globalThis.__worldbookCodeRan, undefined);
  }
});
