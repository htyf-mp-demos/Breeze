import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergeByUniqueKey} from '../src/sync/mergeByUniqueKey';

test('历史和收藏按键合并，较新墓碑保留，时间相等时保留本地',()=>{
  const local=[{uniqueKey:'a',updatedAt:'2026-01-01T00:00:00.123456Z',deleted:false,title:'本地'},{uniqueKey:'b',updatedAt:'2026-01-01T00:00:00Z',deleted:false,title:'保留'}];
  const cloud=[{uniqueKey:'a',updatedAt:'2026-01-01T08:00:00.123457+08:00',deleted:true,title:'墓碑'},{uniqueKey:'b',updatedAt:'2026-01-01T00:00:00.000000Z',deleted:true,title:'同时间'},{uniqueKey:'c',updatedAt:'2025-01-01T00:00:00Z',deleted:false,title:'云端'}];
  assert.deepEqual(mergeByUniqueKey(local,cloud),[cloud[0],local[1],cloud[2]]);
  assert.equal(local[0].deleted,false);
});

test('错误时间拒绝合并，避免不完整记录被写回云端',()=>{
  assert.throws(()=>mergeByUniqueKey([],[{uniqueKey:'a',updatedAt:'invalid'}]),/更新时间/);
});
