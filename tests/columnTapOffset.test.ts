import {test} from 'node:test';
import assert from 'node:assert/strict';
import {columnTapOffset} from '../src/reader/gesture';

test('条漫点击按窗口高度滚动，到列表上下边缘时停住',()=>{
  assert.equal(columnTapOffset(200,500,2000,600,'next'),620);
  assert.equal(columnTapOffset(200,500,2000,600,'previous'),0);
  assert.equal(columnTapOffset(1490,500,2000,600,'next'),1500);
  assert.equal(columnTapOffset(1500,500,2000,600,'next'),1500);
  assert.equal(columnTapOffset(0,500,2000,600,'previous'),0);
  assert.equal(columnTapOffset(0,500,200,600,'next'),0);
});
