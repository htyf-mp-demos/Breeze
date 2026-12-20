import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preferenceFromSync} from '../src/sync/preferenceRecordCodec';

const record={uniqueKey:'p:c',source:'p',comicId:'c',updatedAt:'2026-01-01T00:00:00.123456Z',overridesJson:JSON.stringify({readMode:1,volumeKeyPageTurn:true})};
test('解析源端稀疏偏好，保留尚不支持的字段',()=>{
  const result=preferenceFromSync(record);assert.deepEqual(result.preference,{mode:'ltr'});assert.deepEqual(result.unmapped,{volumeKeyPageTurn:true});assert.equal(result.deleted,false);assert.equal(result.updatedAt,record.updatedAt);
});
test('墓碑不启用覆盖，缺省 patch 正确处理，坏数据拒绝',()=>{
  const deleted=preferenceFromSync({...record,deleted:true});assert.deepEqual(deleted.preference,{});assert.equal(deleted.sourcePatch.readMode,1);
  assert.deepEqual(preferenceFromSync({...record,overridesJson:undefined}).preference,{});
  assert.throws(()=>preferenceFromSync({...record,overridesJson:'[]'}),/格式/);
  assert.throws(()=>preferenceFromSync({...record,uniqueKey:'bad'}),/记录/);
});
test('旧格式 readMode 转成偏好，缺失旧列时按源端默认为 0',()=>{
 const {overridesJson:_,...legacy}=record;
 assert.deepEqual(preferenceFromSync({...legacy,readMode:2}).preference,{mode:'rtl'});
 assert.deepEqual(preferenceFromSync({...legacy,readMode:9.8}).preference,{mode:'rtl'});
 assert.deepEqual(preferenceFromSync({...legacy,readMode:-1}).preference,{mode:'column'});
 assert.deepEqual(preferenceFromSync(legacy).preference,{mode:'column'});
 assert.deepEqual(preferenceFromSync({...legacy,readMode:null}).preference,{});
 assert.deepEqual(preferenceFromSync({...legacy,readMode:2,overridesJson:'{}'}).preference,{});
 assert.deepEqual(preferenceFromSync({...legacy,readMode:2,overridesJson:null}).preference,{});
});
