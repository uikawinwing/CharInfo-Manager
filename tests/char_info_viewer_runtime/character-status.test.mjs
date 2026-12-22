import assert from 'node:assert/strict';
import test from 'node:test';
import {
  characterStatus,
  groupStatusChanges,
  statusChanges,
  summarizeActivity,
} from '../../src/char_info_viewer_runtime/characterStatus.ts';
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
  assert.deepEqual(
    statusChanges(snapshot(data), before).map(c => [c.label, c.from, c.to, c.delta]),
    [
      ['好感度', '0', '2', 2],
      ['心里话', '以前', '现在', undefined],
      ['HP', '100', '0', -100],
    ],
  );
});

test('同槽换装、卸下、状态新增和结束不丢失', () => {
  const before = snapshot({
    装备: { 长剑: { 位置: '主手' }, 披风: { 位置: '背部' } },
    状态效果: { 迟缓: { 类型: '减益' } },
  });
  const next = snapshot({ 装备: { 法杖: { 位置: '主手' } }, 状态效果: { 护盾: { 类型: '增益', 层数: 2 } } });
  assert.deepEqual(
    statusChanges(next, before).map(c => [c.label, c.from, c.to]),
    [
      ['主手', '长剑', '法杖'],
      ['背部', '披风', '已卸下'],
      ['护盾', '未生效', '增益 · 2 层'],
      ['迟缓', '减益', '已结束'],
    ],
  );
});

test('回复摘要优先显示生命危急和新减益，单独倒计时不提醒', () => {
  const before = snapshot({ 生命值: 600, 体力值: 500, 状态效果: { 护盾: { 类型: '增益', 剩余时间: '2 回合' } } });
  const summary = data =>
    summarizeActivity({
      data,
      innerThought: '',
      inScene: false,
      affinity: null,
      baseline: { status: before, messageId: 1 },
    });
  const next = { 生命值: 600, 体力值: 500, 状态效果: { 护盾: { 类型: '增益', 剩余时间: '1 回合' } } };
  assert.equal(summary(next).priority, 0);
  next.体力值 = 200;
  assert.equal(summary(next).items[0].text, 'SP -300');
  next.状态效果.迟缓 = { 类型: '减益' };
  assert.equal(summary(next).priority, 5);
  next.生命值 = 0;
  assert.equal(summary(next).priority, 6);
  assert.match(summary(next).items[0].text, /HP -600/);
});

test('个人动态显示技能、属性和背包的具体变化，名单每类只提示一次', () => {
  const data = { 技能: { 潮汐: { 等级: 2, 消耗: 10 } }, 属性: { 力量: 9 }, 背包: { 药水: { 数量: 3 } } };
  const before = snapshot(data);
  data.技能.潮汐.等级++;
  data.技能.潮汐.消耗 = 8;
  data.属性.力量++;
  data.背包.药水.数量--;
  const changes = statusChanges(snapshot(data), before);
  assert.equal(changes.length, 4);
  assert.equal(changes.find(c => c.label === '背包 · 药水 · 数量').delta, -1);
  const row = summarizeActivity({ data, innerThought: '', affinity: null, inScene: false, baseline: {status: before, messageId: 0} });
  assert.deepEqual(row.items.map(item => item.text), ['属性更新', '技能更新', '背包更新']);
});

test('动态按阅读顺序归类，同一物品只列一次且数量排在描述前', () => {
  const before = snapshot({ 好感度: 17, 体力值: 3000, 心里话: '先走', 着装: '旧衣',
    背包: { '瓶 · 蓝': { 描述: '旧', 数量: 1 }, 药草: { 数量: 4 } }, 技能: { 格挡: { 等级: 1 } } });
  const now = snapshot({ 好感度: 19, 体力值: 2750, 心里话: '等我', 着装: '新衣',
    背包: { '瓶 · 蓝': { 描述: '新', 数量: 3 }, 药草: { 数量: 2 } }, 技能: { 格挡: { 等级: 2 } } });
  const groups = groupStatusChanges(statusChanges(now, before));
  assert.deepEqual(groups.map(g => g.title), ['数值变化', '心里话', '背包', '技能', '档案']);
  assert.deepEqual(groups[0].items[0].fields.map(f => f.delta), [2, -250]);
  assert.deepEqual(groups[2].items.map(i => i.name), ['瓶 · 蓝', '药草']);
  assert.deepEqual(groups[2].items[0].fields.map(f => [f.field, f.narrative]), [['数量', false], ['描述', true]]);
  assert.deepEqual(groups[4].items[0].fields.map(f => [f.from, f.to]), [['旧衣', '新衣']]);
});
