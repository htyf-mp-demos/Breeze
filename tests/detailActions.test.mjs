import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detailActions,
  detailActionWidth,
  readDetailActions,
  saveDetailAction,
} from '../src/settings/detailActions.ts';
test('详情操作按原顺序显示，独立隐藏且重建后恢复', () => {
  const values = new Map();
  const create = () => ({
    getString: key => values.get(key),
    set: (key, value) => values.set(key, value),
  });
  assert.deepEqual(readDetailActions(create()), [
    'Like',
    'Comment',
    'LocalCollect',
    'CloudCollect',
  ]);
  for (const item of detailActions) saveDetailAction(create(), item, false);
  assert.deepEqual(readDetailActions(create()), []);
  saveDetailAction(create(), 'CloudCollect', true);
  assert.deepEqual(readDetailActions(create()), ['CloudCollect']);
});
test('操作区根据实际宽度最多排两列或四列，限制独立按钮宽度', () => {
  assert.equal(detailActionWidth(320, 4), 155);
  assert.equal(detailActionWidth(419, 3), 204.5);
  assert.equal(detailActionWidth(420, 4), 97.5);
  assert.equal(detailActionWidth(600, 1), 220);
  assert.equal(detailActionWidth(900, 2), 136);
  assert.equal(detailActionWidth(420, 0), 0);
});
