import {test} from 'node:test';
import assert from 'node:assert/strict';
import {floatingReaderControlPlacement} from '../src/reader/floatingReaderControls';

test('自动阅读和墨水屏按钮随全局左手模式交换左右',()=>{
  assert.deepEqual(floatingReaderControlPlacement(false,false,34,'auto'),{left:undefined,right:14,bottom:48});
  assert.deepEqual(floatingReaderControlPlacement(false,false,34,'refresh'),{left:14,right:undefined,bottom:48});
  assert.deepEqual(floatingReaderControlPlacement(true,false,34,'auto'),{left:14,right:undefined,bottom:48});
  assert.deepEqual(floatingReaderControlPlacement(true,false,34,'refresh'),{left:undefined,right:14,bottom:48});
});
test('悬浮按钮在菜单显示时也避开底部安全区',()=>{
  assert.equal(floatingReaderControlPlacement(false,true,34,'auto').bottom,156);
  assert.equal(floatingReaderControlPlacement(false,false,0,'auto').bottom,14);
});
