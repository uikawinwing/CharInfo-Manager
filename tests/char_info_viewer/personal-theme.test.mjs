import assert from 'node:assert/strict';
import test from 'node:test';
import { personalTheme } from '../../src/char_info_viewer/components/illustrated/personalTheme.ts';

test('DX 只匹配完整姓名，忽略分隔符，允许繁简全名', () => {
  assert.equal(personalTheme('艾璃丝·赛瑞利亚'), 'iris');
  assert.equal(personalTheme('安娜斯塔西娅·佛罗伦丝·瓦雷利乌斯'), 'anastasia');
  assert.equal(personalTheme('維納絲・珀菈 索倫蒂斯'), 'venus');
  assert.equal(personalTheme('瑟涟·赛瑞利亚'), 'seren');
  assert.equal(personalTheme('露弥'), 'lumi');
  for (const name of ['艾璃丝', '露弥尔', '另一位露弥', '', undefined]) assert.equal(personalTheme(name), undefined);
});
