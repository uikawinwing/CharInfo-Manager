import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { checkWritable, fileProfile, openJson, updatedFile, writeOriginal } = require('../../src/char_info_profile_editor/web/editorFile.ts');

const original = '\uFEFF{ "entries" : [ { "content":"abc", "other": [1,{},[true,null]] }, {"content":"姓名：测试"}],\r\n"id":98765432100000001234 }\r\n';
const profile = { characterName: '测试', avatarUrl: '', coverUrl: '', entranceQuote: '你好', raceColor: '', tierColor: '', gallery: [{ title: '主图', sources: ['https://example.test/a.png'] }] };
const asFile = text => new File([text], 'test.json');

test('only replaces the selected value, preserving BOM, large IDs and whitespace', async () => {
  const src = { ...await openJson(asFile(original)), key: '1' };
  const updated = updatedFile(src, profile);
  const entry = JSON.parse(updated.raw.slice(1)).entries[1];
  assert.equal(updated.raw.replace(JSON.stringify(entry.content), '"姓名：测试"'), original);
  assert.equal(fileProfile(updated).entranceQuote, '你好');
  const invalid = original.replace('"姓名：测试"','"duplicate","content":"姓名：测试"');
  assert.throws(() => updatedFile({ ...src, raw:invalid }, profile), /重复/);
});

test('refuses permission denial or an edit before commit and verifies after close', async () => {
  let raw = JSON.stringify({ format:'char-info-profile',version:1,profile,extra:[true] });
  let staged, aborted, conflict = true;
  const handle = { getFile: () => asFile(raw), requestPermission: () => 'denied',
    createWritable: () => ({ write(text) { staged = text; if (conflict) raw += ' '; },
      abort() { aborted = true; return Promise.resolve(); }, close() { raw = staged; } }) };
  const src = await openJson(asFile(raw),handle);
  const next = updatedFile(src,{ ...profile, entranceQuote:'更新' });
  await assert.rejects(checkWritable(src), /权限/);
  await assert.rejects(writeOriginal(src,next), /未覆盖/);
  assert.ok(aborted);
  assert.equal(raw,src.raw+' ');
  handle.requestPermission = () => 'granted';
  await assert.rejects(checkWritable(src), /未覆盖/);
  raw = src.raw;
  conflict = false;
  await checkWritable(src);
  await writeOriginal(src,next);
  assert.equal(JSON.parse(raw).profile.entranceQuote,'更新');
  assert.deepEqual(JSON.parse(raw).extra,[true]);
});
