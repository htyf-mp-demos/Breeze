import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateFolderLinkForCommit} from '../src/sync/validateFolderLinkPlan';
import {planFolderLinkMerge} from '../src/sync/planFolderLinkMerge';
import type {SyncFolder,SyncLink} from '../src/sync/folderLinkMerge';
const folder=(syncId:string,parentSyncId:string|null):SyncFolder=>({syncId,parentSyncId,uniqueKey:`${parentSyncId??''}|${syncId}|favorite`,name:syncId,typeData:'favorite',versionVectorJson:'{}',deletedAt:null,createdAt:1,updatedAt:1});
const link=(id:string,folderSyncId:string|null):SyncLink=>({uniqueKey:`${id}|${folderSyncId??''}|favorite`,comicUniqueKey:id,folderSyncId,typeData:'favorite',versionVectorJson:'{}',deletedAt:null,createdAt:1,updatedAt:1});

test('有效目录树和活动链接通过检查',()=>{
  assert.doesNotThrow(()=>validateFolderLinkForCommit([folder('a',null),folder('b','a')],[link('comic','b')]));
});
test('拒绝重复唯一键、循环、失效目录和无效版本向量',()=>{
  assert.throws(()=>validateFolderLinkForCommit([folder('a',null),{...folder('b',null),uniqueKey:'|a|favorite'}],[]),/唯一键重复/);
  assert.throws(()=>validateFolderLinkForCommit([folder('a','b'),folder('b','a')],[]),/循环/);
  assert.throws(()=>validateFolderLinkForCommit([folder('a',null)],[link('comic','missing')]),/目录不可用/);
  assert.throws(()=>validateFolderLinkForCommit([{...folder('a',null),versionVectorJson:'bad'}],[]),/版本向量无效/);
});
test('源顺序下重名合并的子目录残留旧唯一键时拒绝提交',()=>{
  const old={...folder('old',null),name:'根',uniqueKey:'/根|favorite',versionVectorJson:'{"x":1}'};
  const newer={...folder('new',null),name:'根',uniqueKey:'|根|favorite',versionVectorJson:'{"x":2}'};
  const child={...folder('child',null),name:'子',uniqueKey:'/根/子|favorite'};
  const result=planFolderLinkMerge({localFolders:[old,child],cloudFolders:[newer],localLinks:[],cloudLinks:[],deviceId:'d',mergeNow:10,conflictNow:11,linkNow:12,folderNow:13,newSyncId:()=>{throw Error('不应生成 ID');}});
  assert.equal(result.folders.find(value=>value.syncId==='child')?.parentSyncId,'new');
  assert.equal(result.folders.find(value=>value.syncId==='child')?.uniqueKey,'old|子|favorite');
  assert.throws(()=>validateFolderLinkForCommit(result.folders,result.links),/父级不一致/);
});
