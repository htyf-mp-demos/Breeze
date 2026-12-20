import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PendingSourceAction} from '../src/plugin/pendingSourceAction';

test('切换失败或返回后，晚到的加载结果不能执行已取消的动作',()=>{
  const pending=new PendingSourceAction<{source:string;origin:string}>();
  pending.set({source:'a',origin:'history'});
  assert.equal(pending.take('b'),null);
  assert.equal(pending.cancel()?.origin,'history');
  assert.equal(pending.take('a'),null);
  pending.set({source:'b',origin:'aggregate'});
  assert.equal(pending.take('a'),null);
  assert.equal(pending.take('b')?.origin,'aggregate');
  assert.equal(pending.take('b'),null);
});
