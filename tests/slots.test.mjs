import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildDoublePageSlots} from '../src/reader/slots.ts';
const entries = ['image', 'image', 'image', 'transition', 'image', 'image'].map((type, value) => ({type, value}));
const indices = slots => slots.map(s => s.type === 'transition' ? ['t', s.item.entryIndex] : [s.left?.entryIndex ?? null, s.right?.entryIndex ?? null]);
test('图片按顺序配对，过渡独占且不跨章节配对', () => {
  assert.deepEqual(indices(buildDoublePageSlots(entries)), [[0, 1], [2, null], ['t', 3], [4, 5]]);
});
test('每个图片段都重新插入首空白', () => {
  assert.deepEqual(indices(buildDoublePageSlots(entries, true)), [[null, 0], [1, 2], ['t', 3], [null, 4], [5, null]]);
  assert.deepEqual(buildDoublePageSlots([], true), []);
});
