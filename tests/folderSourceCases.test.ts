// 根据 test/network/sync/comic_sync_core_test.dart 的输入与断言移植；并非运行源测试。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planFolderLinkMerge} from '../src/sync/planFolderLinkMerge';
import type {SyncFolder,SyncLink} from '../src/sync/folderLinkMerge';

function folder(name:string,id:string,vector:Record<string,number>,updatedAt=1,parent:string|null=null,deletedAt:number|null=null):SyncFolder {
  return {syncId:id,parentSyncId:parent,uniqueKey:`${parent??''}|${name}|favorite`,name,typeData:'favorite',versionVectorJson:JSON.stringify(vector),deletedAt,createdAt:1,updatedAt};
}
function link(comic:string,id:string,vector:Record<string,number>={}):SyncLink {
  return {uniqueKey:`${comic}|${id}|favorite`,comicUniqueKey:comic,folderSyncId:id,typeData:'favorite',versionVectorJson:JSON.stringify(vector),deletedAt:null,createdAt:1,updatedAt:1};
}
function merge(localFolders:SyncFolder[]=[],cloudFolders:SyncFolder[]=[],localLinks:SyncLink[]=[],cloudLinks:SyncLink[]=[]){let sequence=0;return planFolderLinkMerge({localFolders,cloudFolders,localLinks,cloudLinks,deviceId:'test-device',mergeNow:10,conflictNow:11,linkNow:12,folderNow:13,newSyncId:()=>`generated-${++sequence}`});}

test('源用例：重名目录活跃胜出，迁移子目录和链接',()=>{
  const local=folder('conflict','sync_local',{device_local:2},2000),cloud=folder('conflict','sync_cloud',{device_cloud:1},1000),child=folder('child','child_sync',{device_cloud:1},1,'sync_cloud');
  const result=merge([local],[cloud,child],[],[link('test:comic1','sync_cloud',{device_cloud:1})]);
  assert.equal(result.folders.length,2);assert.equal(result.folders.find(item=>item.name==='conflict')?.syncId,'sync_local');
  assert.equal(result.folders.find(item=>item.name==='child')?.parentSyncId,'sync_local');assert.equal(result.links[0].folderSyncId,'sync_local');
});
test('源用例：删除版本胜出，子目录与链接随之删除',()=>{
  const deleted=folder('folderA','sync_local',{device_local:2,device_cloud:1},2,null,1),cloud=folder('folderA','sync_cloud',{device_cloud:1}),child=folder('child','sync_child',{device_cloud:1},1,'sync_cloud');
  const result=merge([deleted],[cloud,child],[],[link('test:comic1','sync_cloud',{device_cloud:1})]);
  assert.ok(result.folders.every(item=>item.deletedAt!=null));assert.notEqual(result.links[0].deletedAt,null);
});
test('源用例：相同向量和时间按同步 ID 字典序决胜',()=>{
  const local=folder('folderA','sync_zzz',{device_local:1,device_cloud:1},1000),cloud=folder('folderA','sync_aaa',{device_local:1,device_cloud:1},1000);
  const result=merge([local],[cloud]);assert.equal(result.folders.length,1);assert.equal(result.folders[0].syncId,'sync_zzz');
});
test('源用例：混合旧链接与新格式文件夹能恢复引用',()=>{
  const current=folder('folderA','sync_folder',{device_local:1}),old={...link('test:comic1','', {device_cloud:1}),uniqueKey:'test:comic1|/folderA|favorite',folderSyncId:null};
  const result=merge([],[current],[],[old]);assert.equal(result.links[0].folderSyncId,'sync_folder');assert.equal(result.links[0].uniqueKey,'test:comic1|sync_folder|favorite');
});
test('源用例：未知目录的链接移到根目录',()=>{
  const result=merge([],[],[],[link('test:comic1','missing_sync',{device_cloud:1})]);
  assert.equal(result.folders.length,0);assert.equal(result.links[0].folderSyncId,null);assert.equal(result.links[0].uniqueKey,'test:comic1||favorite');
});
test('源用例：同一漫画被两个设备加入同一目录时合并为一条',()=>{
  const shared=folder('folderA','sync_folder',{device_local:1}),local=link('test:comic1','sync_folder',{device_local:1}),cloud=link('test:comic1','sync_folder',{device_cloud:1});
  const result=merge([shared],[shared],[local],[cloud]);assert.equal(result.links.length,1);assert.equal(result.links[0].deletedAt,null);
});
test('源用例：500 个文件夹和链接不丢失',()=>{
  const folders:SyncFolder[]=[],links:SyncLink[]=[];
  for(let i=0;i<500;i++){folders.push(folder(`folder${i}`,`sync_folder_${i}`,{device_local:1}));links.push(link(`test:comic${i}`,`sync_folder_${i}`,{device_local:1}));}
  const result=merge([],folders,[],links);assert.equal(result.folders.length,500);assert.equal(result.links.length,500);
});
