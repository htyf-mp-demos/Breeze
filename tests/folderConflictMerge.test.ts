import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveFolderNameConflicts} from '../src/sync/folderConflictMerge';
import type {SyncFolder,SyncLink} from '../src/sync/folderLinkMerge';

const folder=(syncId:string,name:string,parentSyncId:string|null,versionVectorJson:string,updatedAt=1,deletedAt:number|null=null):SyncFolder=>({syncId,parentSyncId,uniqueKey:`${parentSyncId??''}|${name}|favorite`,name,typeData:'favorite',versionVectorJson,deletedAt,createdAt:1,updatedAt});
const link=(comicUniqueKey:string,folderSyncId:string,versionVectorJson:string,updatedAt=1):SyncLink=>({uniqueKey:`${comicUniqueKey}|${folderSyncId}|favorite`,comicUniqueKey,folderSyncId,typeData:'favorite',versionVectorJson,deletedAt:null,createdAt:1,updatedAt});

test('重名文件夹合并子目录、链接和版本，输入不变',()=>{
  const old=folder('old','书架',null,'{"a":1}',1),keep=folder('keep','书架',null,'{"a":2}',2),child=folder('child','子','old','{}');
  const oldLink=link('漫画','old','{"a":2}',5),keepLink=link('漫画','keep','{"a":1}',2),other=link('其他','old','{}');
  const result=resolveFolderNameConflicts({folders:[old,keep,child],links:[oldLink,keepLink,other],deviceId:'device',now:100});
  assert.deepEqual(result.folders.map(value=>value.syncId),['keep','child']);
  assert.equal(result.folders[1].parentSyncId,'keep');assert.equal(result.folders[1].updatedAt,100);
  assert.deepEqual(JSON.parse(result.folders[0].versionVectorJson),{a:2,device:1});
  assert.equal(result.links.length,2);assert.ok(result.links.every(value=>value.folderSyncId==='keep'));
  assert.deepEqual(JSON.parse(result.links.find(value=>value.comicUniqueKey==='漫画')!.versionVectorJson),{a:2,device:1});
  assert.equal(child.parentSyncId,'old');assert.equal(oldLink.folderSyncId,'old');
});
test('删除标记胜出时递归标记两个子树和链接，保留其他类型',()=>{
  const deleted=folder('deleted','书架',null,'{"d":3}',4,3),active=folder('active','书架',null,'{"d":1}'),child=folder('child','子','active','{"x":1}');
  const own=link('漫画','child','{}'),other={...link('其他','child','{}'),typeData:'history'};
  const result=resolveFolderNameConflicts({folders:[active,deleted,child],links:[own,other],deviceId:'device',now:100});
  assert.deepEqual(result.folders.map(value=>value.syncId),['deleted','child']);
  assert.equal(result.folders[1].deletedAt,100);assert.deepEqual(JSON.parse(result.folders[1].versionVectorJson),{x:1,device:1});
  assert.equal(result.links[0].deletedAt,100);assert.equal(result.links[1].deletedAt,null);
});
