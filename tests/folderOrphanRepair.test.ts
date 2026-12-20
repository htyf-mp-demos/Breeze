import {test} from 'node:test';
import assert from 'node:assert/strict';
import {repairFolderOrphans} from '../src/sync/folderOrphanRepair';
import {planFolderLinkMerge} from '../src/sync/planFolderLinkMerge';
import type {SyncFolder,SyncLink} from '../src/sync/folderLinkMerge';
const folder=(syncId:string,parentSyncId:string|null,versionVectorJson='{}',deletedAt:number|null=null,updatedAt=1):SyncFolder=>({syncId,parentSyncId,uniqueKey:`${parentSyncId??''}|${syncId}|favorite`,name:syncId,typeData:'favorite',versionVectorJson,deletedAt,createdAt:1,updatedAt});
const link=(comicUniqueKey:string,folderSyncId:string|null,versionVectorJson='{}',updatedAt=1,uniqueKey=`${comicUniqueKey}|${folderSyncId??''}|favorite`):SyncLink=>({uniqueKey,comicUniqueKey,folderSyncId,typeData:'favorite',versionVectorJson,deletedAt:null,createdAt:1,updatedAt});
const repair=(folders:SyncFolder[],links:SyncLink[])=>{let next=0;return repairFolderOrphans({folders,links,deviceId:'device',linkNow:10,folderNow:20,newSyncId:()=>`new${++next}`});};

test('链接领先时复活已删除目录，目录领先时标记链接',()=>{
  const resurrect=folder('resurrect',null,'{"a":1}',3,2),deleted=folder('deleted',null,'{"a":4}',3,2);
  const a=link('a','resurrect','{"a":2}',3),b=link('b','deleted','{"a":3}',4);
  const result=repair([resurrect,deleted],[a,b]);
  assert.equal(result.folders[0].deletedAt,null);assert.deepEqual(JSON.parse(result.folders[0].versionVectorJson),{a:2,device:1});
  assert.equal(result.links[1].deletedAt,10);assert.deepEqual(JSON.parse(result.links[1].versionVectorJson),{a:4,device:1});
  assert.equal(resurrect.deletedAt,3);assert.equal(b.deletedAt,null);
});
test('旧路径创建缺失的目录链，未知 ID 的非旧路径链接回到根目录',()=>{
  const a=link('a',null,'{"a":1}',1,'a|/根/子|favorite'),b=link('b','unknown');
  const result=repair([], [a,b]);
  assert.deepEqual(result.folders.map(value=>[value.name,value.parentSyncId]),[['根',null],['子','new1']]);
  assert.equal(result.links[0].folderSyncId,'new2');assert.equal(result.links[0].uniqueKey,'a|new2|favorite');
  assert.equal(result.links[1].folderSyncId,null);assert.equal(result.links[1].uniqueKey,'b||favorite');
});
test('缺失父目录导致孤儿子树和其链接按顺序标记删除',()=>{
  const child=folder('child','missing'),grandchild=folder('grandchild','child'),a=link('a','grandchild');
  const result=repair([child,grandchild],[a]);
  assert.deepEqual(result.folders.map(value=>value.deletedAt),[20,20]);assert.equal(result.links[0].deletedAt,20);
  assert.deepEqual(JSON.parse(result.links[0].versionVectorJson),{device:1});
});

test('预处理、重名合并和孤儿修复按源端顺序衔接',()=>{
  const old={...folder('old',null,'{"a":1}',null,1),name:'根',uniqueKey:'/根|favorite'};
  const newer={...folder('new',null,'{"a":2}',null,2),name:'根',uniqueKey:'|根|favorite'};
  const child={...folder('child',null,'{}'),name:'子',uniqueKey:'/根/子|favorite'};
  const item=link('a',null,'{}',1,'a|/根/子|favorite');
  const result=planFolderLinkMerge({localFolders:[old,child],cloudFolders:[newer],localLinks:[item],cloudLinks:[],deviceId:'device',mergeNow:10,conflictNow:11,linkNow:12,folderNow:13,newSyncId:()=>{throw Error('不应生成 ID');}});
  assert.equal(result.folders.find(value=>value.syncId==='child')?.parentSyncId,'new');
  assert.equal(result.links[0].folderSyncId,'child');assert.equal(result.links[0].uniqueKey,'a|child|favorite');
  assert.equal(child.parentSyncId,null);assert.equal(item.folderSyncId,null);
});
