import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {commitExpandedReaderSync,snapshotExpandedReaderSync,planExpandedReaderSync} from '../src/sync/planExpandedReaderSync';
import {historyToSync} from '../src/sync/comicRecordCodec';
import {ReadHistoryStore} from '../src/reader/readHistory';
import {FollowStore} from '../src/reader/followStore';
import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {materializeReaderPayload} from '../src/sync/materializeReaderPayload';
import type {SyncPreview} from '../src/sync/previewComicSync';

const history={source:'p',comicId:'c',title:'漫画',description:'',cover:{},creator:{},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',deleted:false,chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,lastReadAt:'2026-01-02T00:00:00Z'};
const folder={syncId:'folder',parentSyncId:null,uniqueKey:'|收藏|favorite',name:'收藏',typeData:'favorite',versionVectorJson:'{"remote":1}',deletedAt:null,createdAt:1,updatedAt:2};
const link={uniqueKey:'p:c|folder|favorite',comicUniqueKey:'p:c',folderSyncId:'folder',typeData:'favorite',versionVectorJson:'{"remote":1}',deletedAt:null,createdAt:1,updatedAt:2};
const raw={version:'v1',histories:[historyToSync({...history,pageIndex:7,updatedAt:'2099-01-01T00:00:00Z'})],favorites:[],readPreferences:[],follows:[],folders:[folder],links:[link]};
const preview=(value:Record<string,unknown>):SyncPreview=>({path:'/Breeze_v1/comic_1.bin',histories:[],favorites:[],readPreferences:[],raw:value});
const clock={deviceId:'device',mergeNow:10,conflictNow:11,linkNow:12,folderNow:13,newSyncId:()=>{throw Error('不应生成 ID');}};
function setup(){const values=new Map<string,string>();let fail='';const backend={getString:(key:string)=>values.get(key),getAllKeys:()=>[...values.keys()],set:(key:string,value:string)=>{if(key===fail){fail='';throw Error('模拟中断');}values.set(key,value);}};const storage=new RecoverableBatchStorage(backend);backend.set('reader-history:v1:["p","c"]',JSON.stringify(history));return {storage,fail:(key:string)=>{fail=key;}};}

test('旧阅读记录从相同漫画的下载详情补齐元数据并保持原阅读时间',()=>{
  const f=setup(),key='reader-history:v1:["p","c"]',downloadKey='reader-download:v1:["p","c"]';
  const {description,cover,creator,titleMeta,metadata,updatedAt,deleted,...legacy}=history;
  f.storage.set(key,JSON.stringify(legacy));f.storage.set(downloadKey,JSON.stringify({source:'p',comicId:'c',comicMetadata:{description:'下载简介',cover:{url:'cover'},creator:{name:'作者'},titleMeta:[],metadata:[]}}));
  const snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview({...raw,histories:[],folders:[],links:[]}),clock);
  const payload=materializeReaderPayload(snapshot,changes);assert.equal(payload.histories[0].description,'下载简介');assert.equal(payload.histories[0].pageIndex,3);
  assert.equal(payload.histories[0].updatedAt,history.lastReadAt);assert.equal(payload.histories[0].deleted,false);
  commitExpandedReaderSync(f.storage,snapshot,changes);assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.description,'下载简介');
});

test('从收藏补齐时保留历史已有字段，不借用其他漫画或损坏数据',()=>{
  const f=setup(),key='reader-history:v1:["p","c"]',favoriteKey='reader-favorite:v1:["p","c"]';
  const {cover,creator,titleMeta,metadata,...partial}=history;f.storage.set(key,JSON.stringify({...partial,description:'原简介'}));
  f.storage.set(favoriteKey,JSON.stringify({...history,description:'收藏简介',cover:{url:'favorite'}}));
  const snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview({...raw,histories:[],folders:[],links:[]}),clock);
  const record=materializeReaderPayload(snapshot,changes).histories[0];assert.equal(record.description,'原简介');assert.equal(JSON.parse(record.cover).url,'favorite');
  f.storage.set(favoriteKey,JSON.stringify({...history,comicId:'different'}));assert.throws(()=>snapshotExpandedReaderSync(f.storage),/元数据缺失|身份不符/);
});

test('用于补齐的下载详情在提交前改变时，不保存过期数据',()=>{
  const f=setup(),key='reader-history:v1:["p","c"]',downloadKey='reader-download:v1:["p","c"]';
  const {cover,creator,titleMeta,metadata,...partial}=history;f.storage.set(key,JSON.stringify(partial));
  const download={source:'p',comicId:'c',comicMetadata:{description:'简介',cover:{},creator:{},titleMeta:[],metadata:[]}};
  f.storage.set(downloadKey,JSON.stringify(download));const snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview({...raw,histories:[],folders:[],links:[]}),clock);
  f.storage.set(downloadKey,JSON.stringify({...download,comicMetadata:{...download.comicMetadata,description:'新简介'}}));
  assert.throws(()=>commitExpandedReaderSync(f.storage,snapshot,changes),/快照已变化/);assert.equal(JSON.parse(f.storage.getString(key)!).cover,undefined);
});

test('真实书架存储和追更存储可读取合并结果，下载目录保留在本地',()=>{
  const f=setup(),folders=new FolderShelfStore(f.storage,'local',()=> 'local-download',()=>1000);
  const download=folders.create('download',null,'离线');
  const follow={uniqueKey:'p:c',source:'p',comicId:'c',title:'远端追更',description:'',cover:'{}',creator:'{}',titleMeta:'[]',metadata:'[]',lastChapterCount:1,detectedChapterCount:2,detectedChapterTitle:'第二章',hasUpdate:true,updateTime:'2026-01-02T00:00:00Z',deleted:false,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',schemaVersion:1};
  const snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview({...raw,follows:[follow]}),clock);
  const payload=materializeReaderPayload(snapshot,changes);
  assert.equal(payload.follows[0].title,'远端追更');assert.deepEqual(payload.folders.map(item=>item.syncId),['folder']);
  commitExpandedReaderSync(f.storage,snapshot,changes);
  assert.equal(new FollowStore(f.storage).get('p','c')?.detectedChapterTitle,'第二章');
  assert.equal(folders.children('favorite')[0].syncId,'folder');assert.equal(folders.children('download')[0].syncId,download.syncId);
});
test('远端文件夹或链接身份重复时拒绝合并，保留本地历史和下载目录',()=>{
  const f=setup(),folders=new FolderShelfStore(f.storage,'local',()=> 'local-download',()=>1000);
  folders.create('download',null,'离线');const snapshot=snapshotExpandedReaderSync(f.storage);
  assert.throws(()=>planExpandedReaderSync(snapshot,preview({...raw,folders:[folder,{...folder,name:'另一个'}]}),clock),/身份重复/);
  assert.throws(()=>planExpandedReaderSync(snapshot,preview({...raw,links:[link,{...link,updatedAt:3}]}),clock),/身份重复/);
  assert.throws(()=>planExpandedReaderSync(snapshot,preview({...raw,folders:[{...folder,syncId:'local-download'}],links:[]}),clock),/类型不一致/);
  assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,3);
  assert.equal(folders.children('download')[0].name,'离线');
});

test('历史与文件夹记录在批次中断后一起恢复',()=>{
  const f=setup(),snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview(raw),clock);
  assert.equal(changes.length,2);f.fail('reader:sync:folder-links:v1');assert.throws(()=>commitExpandedReaderSync(f.storage,snapshot,changes),/模拟中断/);
  assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,7);
  const restored=snapshotExpandedReaderSync(f.storage);assert.equal(restored.folders[0].syncId,'folder');assert.equal(restored.links[0].folderSyncId,'folder');
});
test('快照后文件夹变化时不提交历史，无效追更也会拒绝',()=>{
  const f=setup(),snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview(raw),clock);
  f.storage.set('reader:sync:folder-links:v1',JSON.stringify({version:1,folders:[],links:[]}));
  assert.throws(()=>commitExpandedReaderSync(f.storage,snapshot,changes),/已变化/);assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,3);
  assert.throws(()=>planExpandedReaderSync(snapshot,preview({...raw,follows:[{uniqueKey:'x'}]}),clock),/追更记录无效/);
});
test('快照后新增未包含在写入集合中的历史会阻止提交',()=>{
  const f=setup(),snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview(raw),clock);
  f.storage.set('reader-history:v1:["p","new"]',JSON.stringify({...history,comicId:'new'}));
  assert.throws(()=>commitExpandedReaderSync(f.storage,snapshot,changes),/快照已变化/);
  assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,3);
});
test('本次不修改文件夹时仍检查快照后新出现的文件夹数据',()=>{
  const f=setup(),snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview({...raw,folders:[],links:[]}),clock);
  assert.equal(changes.length,1);
  f.storage.set('reader:sync:folder-links:v1',JSON.stringify({version:1,folders:[folder],links:[link]}));
  assert.throws(()=>commitExpandedReaderSync(f.storage,snapshot,changes),/快照已变化/);
  assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,3);
});
test('源顺序生成的旧父级唯一键不一致时不生成批次',()=>{
  const f=setup(),snapshot=snapshotExpandedReaderSync(f.storage);
  const a={...folder,syncId:'a',uniqueKey:'|根|favorite',name:'根',versionVectorJson:'{"x":1}'},b={...a,syncId:'b',versionVectorJson:'{"x":2}'};
  const child={...folder,syncId:'child',parentSyncId:'a',uniqueKey:'a|子|favorite',name:'子'};
  assert.throws(()=>planExpandedReaderSync(snapshot,preview({...raw,folders:[a,b,child],links:[]}),clock),/父级不一致/);
  assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,3);
});

test('追更随阅读记录共同恢复并保留未识别字段与删除标记',()=>{
  const f=setup(),snapshot=snapshotExpandedReaderSync(f.storage);
  const follow={uniqueKey:'p:c',source:'p',comicId:'c',title:'漫画',description:'',cover:'{}',creator:'{}',titleMeta:'[]',metadata:'[]',lastChapterCount:1,detectedChapterCount:2,hasUpdate:true,updateTime:'2026-01-02T00:00:00Z',deleted:true,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',schemaVersion:1,extra:'keep'};
  const changes=planExpandedReaderSync(snapshot,preview({...raw,follows:[follow]}),clock);
  assert.equal(changes.length,3);f.fail('reader:sync:follows:v1');assert.throws(()=>commitExpandedReaderSync(f.storage,snapshot,changes),/模拟中断/);
  const restored=snapshotExpandedReaderSync(f.storage);assert.equal(restored.follows[0].deleted,true);assert.equal(restored.follows[0].extra,'keep');assert.equal(restored.follows[0].detectedChapterTitle,'');
  assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,7);assert.equal(restored.links[0].folderSyncId,'folder');
});
test('快照后新出现追更数据时阻止旧方案提交',()=>{
  const f=setup(),snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview(raw),clock);
  f.storage.set('reader:sync:follows:v1',JSON.stringify({version:1,follows:[]}));
  assert.throws(()=>commitExpandedReaderSync(f.storage,snapshot,changes),/快照已变化/);assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,3);
});
test('追更时间相同时保留本地，远端更新时保留远端墓碑',()=>{
  const f=setup(),base={uniqueKey:'p:c',source:'p',comicId:'c',title:'本地',description:'',cover:'{}',creator:'{}',titleMeta:'[]',metadata:'[]',lastChapterCount:1,detectedChapterCount:2,detectedChapterTitle:'',hasUpdate:true,updateTime:'2026-01-02T00:00:00Z',deleted:false,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',schemaVersion:1};
  f.storage.set('reader:sync:follows:v1',JSON.stringify({version:1,follows:[base]}));
  let snapshot=snapshotExpandedReaderSync(f.storage),changes=planExpandedReaderSync(snapshot,preview({...raw,follows:[{...base,title:'远端',deleted:true}]}),clock);
  commitExpandedReaderSync(f.storage,snapshot,changes);assert.equal(snapshotExpandedReaderSync(f.storage).follows[0].title,'本地');
  snapshot=snapshotExpandedReaderSync(f.storage);changes=planExpandedReaderSync(snapshot,preview({...raw,follows:[{...base,title:'远端',deleted:true,updatedAt:'2099-01-01T00:00:00Z'}]}),clock);
  commitExpandedReaderSync(f.storage,snapshot,changes);const result=snapshotExpandedReaderSync(f.storage).follows[0];assert.equal(result.title,'远端');assert.equal(result.deleted,true);
});
