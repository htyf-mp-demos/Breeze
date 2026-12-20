import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {planExpandedReaderSync,snapshotExpandedReaderSync} from '../src/sync/planExpandedReaderSync';
import {materializeReaderPayload} from '../src/sync/materializeReaderPayload';
import {historyToSync} from '../src/sync/comicRecordCodec';
import type {SyncPreview} from '../src/sync/previewComicSync';

const history={source:'p',comicId:'c',title:'漫画',description:'简介',cover:{},creator:{},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',deleted:false,chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,lastReadAt:'2026-01-02T00:00:00Z'};
const preference={uniqueKey:'p:c',source:'p',comicId:'c',updatedAt:'2099-01-01T00:00:00Z',deleted:true,overridesJson:'{"volumeKeyPageTurn":false}'};
const folder={syncId:'folder',parentSyncId:null,uniqueKey:'|收藏|favorite',name:'收藏',typeData:'favorite',versionVectorJson:'{}',deletedAt:null,createdAt:1,updatedAt:2};
const link={uniqueKey:'p:c|folder|favorite',comicUniqueKey:'p:c',folderSyncId:'folder',typeData:'favorite',versionVectorJson:'{}',deletedAt:null,createdAt:1,updatedAt:2};
const follow={uniqueKey:'p:c',source:'p',comicId:'c',title:'漫画',description:'',cover:'{}',creator:'{}',titleMeta:'[]',metadata:'[]',lastChapterCount:1,detectedChapterCount:2,detectedChapterTitle:'',hasUpdate:true,updateTime:'2026-01-02T00:00:00Z',deleted:false,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',schemaVersion:1};
const preview:SyncPreview={path:'/Breeze_v1/comic_1.bin',histories:[],favorites:[],readPreferences:[],raw:{version:'v1',histories:[historyToSync({...history,pageIndex:7,updatedAt:'2099-01-01T00:00:00Z'})],favorites:[],readPreferences:[preference],folders:[folder],links:[link],follows:[follow]}};
const clock={deviceId:'device',mergeNow:10,conflictNow:11,linkNow:12,folderNow:13,newSyncId:()=>{throw Error('不应生成 ID');}};
function setup(){const values=new Map<string,string>(),backend={getString:(key:string)=>values.get(key),getAllKeys:()=>[...values.keys()],set:(key:string,value:string)=>{values.set(key,value);}},storage=new RecoverableBatchStorage(backend);storage.set('reader-history:v1:["p","c"]',JSON.stringify(history));return {storage,values};}

test('从合并计划生成六类源格式数据，不修改底层记录',()=>{
  const f=setup(),before=[...f.values],snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview,clock),payload=materializeReaderPayload(snapshot,changes);
  assert.equal(payload.version,'v1');assert.equal(payload.histories[0].pageIndex,7);assert.equal(payload.follows[0].uniqueKey,'p:c');
  assert.equal(payload.folders[0].syncId,'folder');assert.equal(payload.links[0].folderSyncId,'folder');
  assert.equal(payload.readPreferences[0].deleted,true);assert.deepEqual(JSON.parse(payload.readPreferences[0].overridesJson),{volumeKeyPageTurn:false});
  assert.deepEqual([...f.values],before);
});
test('拒绝与快照不匹配或重复的计划变更',()=>{
  const f=setup(),snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview,clock);
  assert.throws(()=>materializeReaderPayload(snapshot,[{...changes[0],expected:'wrong'}]),/不一致/);
  assert.throws(()=>materializeReaderPayload(snapshot,[changes[0],changes[0]]),/不一致/);
});
test('历史按微秒更新时间倒序，下载目录不进入同步载荷',()=>{
  const f=setup();f.storage.set('reader-history:v1:["p","other"]',JSON.stringify({...history,comicId:'other',updatedAt:'2026-01-02T00:00:00.000001Z'}));
  const snapshot=snapshotExpandedReaderSync(f.storage),downloadFolder={...folder,syncId:'download',typeData:'download',uniqueKey:'|收藏|download'};
  const changes=planExpandedReaderSync(snapshot,{...preview,raw:{...preview.raw,histories:[],folders:[folder,downloadFolder]}},clock);
  const payload=materializeReaderPayload(snapshot,changes);
  assert.deepEqual(payload.histories.map(item=>item.comicId),['other','c']);assert.deepEqual(payload.folders.map(item=>item.syncId),['folder']);
});
