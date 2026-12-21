import assert from 'node:assert/strict';
import test from 'node:test';
import { characterStatus, statusChanges } from '../../src/char_info_viewer_runtime/characterStatus.ts';
import { collectCurrentCharacterSnapshots } from '../../src/char_info_viewer_runtime/currentCharacterLibrary.ts';

function snapshot(data) {
  const [c] = collectCurrentCharacterSnapshots({ stat_data: { 关系列表: { 洛汐: data } } });
  return characterStatus(c);
}

test('同楼原地更新仍保留真实基准，资源和好感显示有符号差值', () => {
  const data = { 生命值: { 当前: 100, 上限: { _基础: 100, 额外: 10 } }, 好感度: 0, 心里话: '以前' };
  const before = snapshot(data);
  assert.deepEqual(statusChanges(before), []);
  assert.deepEqual(statusChanges(snapshot(data), before), []);
  data.生命值.当前 = 0;
  data.好感度 = 2;
  data.心里话 = '现在';
  assert.equal(before.resources.HP.max, 110);
  assert.deepEqual(statusChanges(snapshot(data), before).map(c => [c.label, c.from, c.to, c.delta]), [
    ['好感度', '0', '2', 2], ['心里话', '以前', '现在', undefined], ['HP', '100', '0', -100],
  ]);
});

test('同槽换装、卸下、状态新增和结束不丢失', () => {
  const before = snapshot({ 装备: { 长剑: { 位置: '主手' }, 披风: { 位置: '背部' } }, 状态效果: { 迟缓: { 类型: '减益' } } });
  const next = snapshot({ 装备: { 法杖: { 位置: '主手' } }, 状态效果: { 护盾: { 类型: '增益', 层数: 2 } } });
  assert.deepEqual(statusChanges(next, before).map(c => [c.label,c.from,c.to]), [
    ['主手','长剑','法杖'],['背部','披风','已卸下'],['护盾','未生效','增益 · 2 层'],['迟缓','减益','已结束'],
  ]);
});
