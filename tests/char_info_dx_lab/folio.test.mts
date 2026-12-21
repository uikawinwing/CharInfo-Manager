import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
const require = createRequire(import.meta.url);
const { heraldry } =
  require('../../src/char_info_viewer/folio/heraldry.ts') as typeof import('../../src/char_info_viewer/folio/heraldry.ts');
const { samples } =
  require('../../src/char_info_dx_lab/folio/samples.ts') as typeof import('../../src/char_info_dx_lab/folio/samples.ts');

test('Folio derives distinct example crests without fixture or portrait IDs', () => {
  const marks = samples.map(heraldry);
  assert.equal(new Set(marks.map(m => m.device)).size, samples.length);
  assert.equal(new Set(marks.map(m => m.frame)).size, samples.length);
  assert.deepEqual(heraldry(structuredClone(samples[0])), marks[0]);
  assert.equal(heraldry({ ...samples[0], 姓名: '另一位法师' }).device, marks[0].device);
});

test('Folio keeps the device across tier changes and accepts mixed scripts and formulas', () => {
  const npc = {
    姓名: '露',
    职业: ['抄写员', '牧師'],
    种族: '人魚',
    生命层级: '第四層級',
    属性: { 体质: '3+5=8', 智力: 8 },
  };
  const mark = heraldry(npc);
  assert.equal(mark.label, '潮鰭 · 百合');
  assert.equal(mark.theme.tier, 4);
  assert.deepEqual(mark.peaks, ['体质', '智力']);
  const promoted = heraldry({ ...npc, 生命层级: '第六层级' });
  assert.equal(promoted.label, mark.label);
  assert.equal(promoted.seed, mark.seed);
  assert.notEqual(promoted.colors['--enamel'], mark.colors['--enamel']);
});

test('Folio has a neutral fallback and uses identity when occupation is missing', () => {
  assert.equal(heraldry({}).label, '月桂 · 羅盤');
  assert.deepEqual(heraldry({}).peaks, []);
  assert.equal(heraldry({ 身份: '巡林者' }).device, 'bow');
});

test('Folio reads only an ordered complete personality signature', () => {
  const decoded = heraldry(samples[0]).personality;
  assert.deepEqual(
    decoded?.traits.map(t => t.label),
    ['确认型', '调控型', '蓄动型', '护己型', '锚泊型', '固核型'],
  );
  assert.equal(heraldry({ 性格: ['【RfEpAwCrPf-Sm】', '安静'] }).personality?.traits[5].label, '塑核型');
  for (const 性格 of ['RrEtAwCtPf', '[EtRrAwCtPf-Sk]', '[RrEtAwCtPf-Sx]', '别人的 [RrEtAwCtPf-Sk]'])
    assert.equal(heraldry({ 性格 }).personality, undefined);
});
test('Folio differentiates empires without claiming nationality from incidental references', () => {
  assert.equal(heraldry({ 职业: '帝國騎士' }).faction?.name, '帝国');
  assert.equal(heraldry({ 身份: '亡靈帝國騎士' }).faction?.name, '亡灵帝国');
  assert.equal(heraldry({ 身份: ['骑士', '奥古斯提姆帝国卫兵'] }).faction?.color, '#9b1833');
  assert.equal(heraldry(samples[0]).faction, undefined);
  for (const 身份 of ['前帝国骑士', '索伦蒂斯王国留学生', '精灵王庭卫士、永夜盟约骑士'])
    assert.equal(heraldry({ 身份 }).faction, undefined);
});

const { documentFor } =
  require('../../src/char_info_viewer/folio/documents.ts') as typeof import('../../src/char_info_viewer/folio/documents.ts');
test('Folio uses explicit affiliations, preserves ambiguity and separates preview overrides', () => {
  assert.deepEqual(
    samples.map(s => documentFor(s).kind),
    ['register', 'guild', 'register', 'arcane', 'register', 'army'],
  );
  for (const 身份 of [
    '魔法师',
    '冒险者',
    '前帝国骑士',
    '魔法协会访客',
    '帝國騎士家屬',
    '冒险者公会会员，魔法协会会员',
    '亡灵帝国骑士',
  ])
    assert.equal(documentFor({ 身份 }).kind, 'register');
  assert.equal(documentFor({ 身份: '冒險者公會會員' }).kind, 'guild');
  assert.equal(documentFor({ 职业: ['魔法協會講師'] }).kind, 'arcane');
  assert.equal(documentFor({ 身份: '帝國騎士' }).kind, 'army');
  assert.equal(documentFor({ 身份: '異界信徒' }).title, '人物登记簿');
  const sample = structuredClone(samples[0]);
  for (const format of ['army', 'arcane', 'guild'] as const) assert.equal(documentFor(sample, format).kind, format);
  assert.deepEqual(sample, samples[0]);
});

test('Folio tier one stays anonymous across all offices, then restores the requested layout', () => {
  for (const format of ['auto', 'classic', 'guild', 'arcane', 'army'] as const) {
    const data = { 身份: '帝國騎士', 生命层级: '第一層級' };
    assert.deepEqual(documentFor(data, format), { kind: 'register', title: '人物登记簿' });
    data.生命层级 = '第二层级';
    assert.equal(documentFor(data, format).kind, format === 'auto' ? 'army' : format);
  }
});
