import assert from 'node:assert/strict';
import test from 'node:test';
import { splitReferences, skillCostText } from '../../src/char_info_viewer/folio/entryText.ts';

test('only worldbook references get emphasis, including adjacent names and parameters', () => {
  const text = '先攻检定+4且免疫[迟缓][位移: 2]，伤害−15%，DC=6+5+0.5×精神。';
  const parts = splitReferences(text);
  assert.equal(parts.join(''), text);
  assert.deepEqual(
    parts.filter((_, i) => i % 2),
    ['[迟缓]', '[位移: 2]'],
  );
});
test('leave formulae, links, double brackets and incomplete references unchanged', () => {
  const text = '闪避-2，[1+2]，[网页](https://example.org)，[[名称]]，[未完成';
  assert.deepEqual(splitReferences(text), [text]);
});

test('worldbook action costs are additive and explicit counts take precedence', () => {
  assert.equal(skillCostText('攻击: 650 MP'), '消耗 1 次攻击 + 650 MP');
  assert.equal(skillCostText('动作：16000 MP 与 8000 SP'), '消耗 1 次动作 + 16000 MP + 8000 SP');
  assert.equal(skillCostText('动作: 1 / MP: 0'), '消耗 1 次动作 + 0 MP');
  assert.equal(skillCostText('攻击: 2 / SP: 30'), '消耗 2 次攻击 + 30 SP');
  assert.equal(skillCostText('攻击: 一枚符文'), '消耗 攻击: 一枚符文');
  assert.equal(skillCostText('650 MP'), '消耗 650 MP');
  assert.equal(skillCostText('无'), '无消耗');
});
