import assert from 'node:assert/strict';
import test from 'node:test';
import { getSmartArray } from '../../src/char_info_viewer/services/common.ts';

test('保留标签中的距离括号，同时移除列表外层括号', () => {
  assert.deepEqual(getSmartArray('[精神][有效距离: 中程(4)][控制]'), ['精神', '有效距离: 中程(4)', '控制']);
  assert.deepEqual(getSmartArray('(近程(2), 远程(6))'), ['近程(2)', '远程(6)']);
  assert.deepEqual(getSmartArray('(精神),(控制)'), ['精神', '控制']);
});
