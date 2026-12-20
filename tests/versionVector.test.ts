import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareVersionVectors,mergeVersionedRecords,parseVersionVector} from '../src/sync/versionVector';

const tie=(value:{name:string;deleted:boolean})=>JSON.stringify(value);
test('比较版本向量：相等、单侧领先、并发以及缺失设备',()=>{
  assert.equal(compareVersionVectors({a:1},{a:1,b:0}),'equal');
  assert.equal(compareVersionVectors({a:2},{a:1}),'leftDominates');
  assert.equal(compareVersionVectors({a:1},{a:2}),'rightDominates');
  assert.equal(compareVersionVectors({a:2,b:1},{a:1,b:2}),'conflict');
  assert.deepEqual({...parseVersionVector('{"a":"bad"}')},{});
});
test('领先向量直接胜出，并发冲突合并向量、提升本设备版本',()=>{
  const a={name:'本地',deleted:false,updatedAt:1,versionVectorJson:'{"a":2,"b":1}'},b={name:'云端',deleted:true,updatedAt:2,versionVectorJson:'{"a":1,"b":2}'};
  const merged=mergeVersionedRecords(a,b,'device',20,tie);
  assert.equal(merged.name,'云端');assert.equal(merged.deleted,true);assert.equal(merged.updatedAt,20);assert.deepEqual(JSON.parse(merged.versionVectorJson),{a:2,b:2,device:1});
  assert.equal(a.updatedAt,1);assert.equal(b.updatedAt,2);
  assert.equal(mergeVersionedRecords({...a,versionVectorJson:'{"a":3}'},{...b,versionVectorJson:'{"a":2}'},'device',20,tie).name,'本地');
});
test('向量及时间相同但内容冲突时确定性选胜并提升版本，完全相同则不提升',()=>{
  const a={name:'a',deleted:false,updatedAt:5,versionVectorJson:'{"a":1}'},b={...a,name:'b'};
  assert.equal(mergeVersionedRecords(a,b,'device',8,tie).name,'b');
  assert.deepEqual(JSON.parse(mergeVersionedRecords(a,b,'device',8,tie).versionVectorJson),{a:1,device:1});
  assert.equal(mergeVersionedRecords(a,{...a},'device',8,tie),a);
});
