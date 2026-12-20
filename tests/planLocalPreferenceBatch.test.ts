import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearComicPreference,readComicPreference,writeComicPreference} from '../src/reader/comicPreference';
import {planLocalPreferenceBatch,snapshotLocalPreferences} from '../src/sync/planLocalPreferenceBatch';
import {targetPreferenceToSource} from '../src/sync/readerPreferenceCodec';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';

const remote={uniqueKey:'p:c',source:'p',comicId:'c',updatedAt:'2099-01-01T00:00:00Z',deleted:false,overridesJson:JSON.stringify({readMode:2,volumeKeyPageTurn:false})};
function setup(){const values=new Map<string,string>();const raw={getString:(key:string)=>values.get(key),getAllKeys:()=>[...values.keys()],set:(key:string,value:string)=>{values.set(key,value);}};return {values,storage:new RecoverableBatchStorage(raw)};}
test('偏好合并保留源端未映射字段，本地更改后仍能保留原字段',()=>{
  const {storage}=setup(),snapshot=snapshotLocalPreferences(storage),batch=planLocalPreferenceBatch(snapshot,[remote]);storage.commit(batch);
  assert.deepEqual(readComicPreference(storage,'p','c'),{mode:'rtl'});
  writeComicPreference(storage,'p','c',{double:true});const key='reader:comicPreference:v1:["p","c"]',raw=JSON.parse(storage.getString(key)!);
  assert.equal(raw.__sourcePatch.volumeKeyPageTurn,false);assert.deepEqual(targetPreferenceToSource(readComicPreference(storage,'p','c'),raw.__sourcePatch),{readMode:2,volumeKeyPageTurn:false,doublePageMode:true});
  clearComicPreference(storage,'p','c');const cleared=JSON.parse(storage.getString(key)!);assert.equal(cleared.__sync.deleted,true);assert.equal(cleared.__sourcePatch,undefined);
});
test('旧偏好无可靠时间时不生成批次，快照后的编辑不会被覆盖',()=>{
  const {storage}=setup(),key='reader:comicPreference:v1:["p","c"]';storage.set(key,JSON.stringify({mode:'ltr'}));assert.throws(()=>snapshotLocalPreferences(storage),/同步时间/);
  writeComicPreference(storage,'p','c',{double:true});const snapshot=snapshotLocalPreferences(storage),batch=planLocalPreferenceBatch(snapshot,[remote]);
  writeComicPreference(storage,'p','c',{mode:'column'});assert.throws(()=>storage.commit(batch),/已变化/);assert.equal(readComicPreference(storage,'p','c').mode,'column');
});
test('旧版远端阅读方向可通过合并写入本地偏好',()=>{
 const {storage}=setup(),snapshot=snapshotLocalPreferences(storage);
 const {overridesJson:_,...legacy}=remote;
 storage.commit(planLocalPreferenceBatch(snapshot,[{...legacy,readMode:2}]));
 assert.deepEqual(readComicPreference(storage,'p','c'),{mode:'rtl'});
});
