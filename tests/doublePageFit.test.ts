import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitDoublePageImage} from '../src/reader/doublePageFit';

test('高图按高度缩小后左右分别贴紧中缝',()=>{
  assert.deepEqual(fitDoublePageImage(200,300,3,'right'),{width:100,height:300,left:100,top:0});
  assert.deepEqual(fitDoublePageImage(200,300,3,'left'),{width:100,height:300,left:0,top:0});
});
test('宽图按半页宽度缩放并垂直居中',()=>{
  assert.deepEqual(fitDoublePageImage(200,300,0.5,'right'),{width:200,height:100,left:0,top:100});
  assert.deepEqual(fitDoublePageImage(200,300,NaN,'left'),{width:200,height:200,left:0,top:50});
});
