import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseSyncFolder,prepareFolderLinkMerge} from '../src/sync/folderLinkMerge';
import {resolveFolderNameConflicts} from '../src/sync/folderConflictMerge';

const folder=(syncId:string,uniqueKey:string,name:string,vector='{}',updatedAt=1)=>({id:99,syncId,parentSyncId:null,uniqueKey,name,typeData:'favorite',versionVectorJson:vector,deletedAt:null,createdAt:1,updatedAt});
const link=(uniqueKey:string,comicUniqueKey:string,vector='{}',updatedAt=1)=>({id:77,uniqueKey,comicUniqueKey,folderSyncId:null,typeData:'favorite',versionVectorJson:vector,deletedAt:null,createdAt:1,updatedAt});
const prepare=(localFolders:unknown[],cloudFolders:unknown[],localLinks:unknown[],cloudLinks:unknown[])=>prepareFolderLinkMerge({localFolders,cloudFolders,localLinks,cloudLinks,deviceId:'device',now:20,newSyncId:()=> 'generated'});

test('旧路径关联恢复父目录和链接，并规范化文件夹键',()=>{
  const parent=folder('p','/根|favorite','根'),child=folder('c','/根/子|favorite','子'),oldLink=link('comic|/根/子|favorite','comic');
  const result=prepare([parent,child],[],[oldLink],[]);
  assert.equal(result.folders[1].parentSyncId,'p');assert.equal(result.folders[1].uniqueKey,'p|子|favorite');
  assert.equal(result.links[0].folderSyncId,'c');assert.equal(child.parentSyncId,null);assert.equal(oldLink.folderSyncId,null);
});
test('同一同步 ID 的并发版本合并向量且剔除本地 ID',()=>{
  const result=prepare([folder('same','|本地|favorite','本地','{"a":2,"b":1}',1)],[folder('same','|云端|favorite','云端','{"a":1,"b":2}',2)],[],[]);
  assert.equal(result.folders.length,1);assert.equal(result.folders[0].name,'云端');assert.equal(result.folders[0].updatedAt,20);
  assert.deepEqual(JSON.parse(result.folders[0].versionVectorJson),{a:2,b:2,device:1});assert.equal('id' in result.folders[0],false);
});
test('缺少旧同步 ID 时分配新身份，格式错误不会产生部分结果',()=>{
  const old={...folder('','/根|favorite','根')};delete (old as {syncId?:string}).syncId;
  assert.equal(prepare([old],[],[],[]).folders[0].syncId,'generated');
  assert.throws(()=>parseSyncFolder({...old,updatedAt:'bad'}),/时间无效/);
});
test('链接按漫画、目录和类型合并而非本地唯一键',()=>{
  const a=link('old-local','comic','{"a":1}',1),b=link('old-cloud','comic','{"a":2}',2);
  const result=prepare([],[],[a],[b]);assert.equal(result.links.length,1);assert.equal(result.links[0].uniqueKey,'old-cloud');
});
test('旧路径预处理后重名目录冲突仍可迁移子目录和链接',()=>{
  const local=folder('a','/旧|favorite','旧','{"x":1}',1),remote=folder('b','|旧|favorite','旧','{"x":2}',2);
  const child=folder('c','/旧/子|favorite','子'),oldLink=link('漫画|/旧|favorite','漫画');
  const stage=prepare([local,child],[remote],[oldLink],[]);
  const result=resolveFolderNameConflicts({...stage,deviceId:'device',now:30});
  assert.deepEqual(result.folders.map(item=>item.syncId),['c','b']);
  assert.equal(result.folders.find(item=>item.syncId==='c')?.parentSyncId,'b');
  assert.equal(result.links[0].folderSyncId,'b');assert.equal(stage.links[0].folderSyncId,'a');
});
