import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {transferFavoriteBatch,deleteFavoriteBatch} from '../src/reader/favoriteShelfBatch';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
function setup(){const data=new Map<string,string>();const raw={getString:(k:string)=>data.get(k),getAllKeys:()=>[...data.keys()],set:(k:string,v:string)=>{data.set(k,v);}};const storage=new RecoverableBatchStorage(raw);let id=0;const store=new FolderShelfStore(storage,'d',()=>`f${++id}`,()=>1000);return {store,storage};}
test('批量复制和移动目录及漫画，保持复制来源和移动目标',()=>{
 const {store}=setup(),a=store.create('favorite',null,'A'),target=store.create('favorite',null,'B');store.addComic('favorite',null,'s:c');
 const selection={folderIds:[a.syncId],comics:[{source:'s',comicId:'c'}],from:null};
 transferFavoriteBatch(store,selection,target.syncId,'copy');assert.equal(store.children('favorite',target.syncId)[0].name,'A');assert.equal(store.links('favorite').length,1);assert.equal(store.links('favorite',target.syncId).length,1);
 assert.throws(()=>transferFavoriteBatch(store,selection,target.syncId,'move'),/已存在/);assert.equal(store.children('favorite').length,2);assert.equal(store.links('favorite').length,1);
});
test('批量删除目录与根漫画时同步删除最后收藏',()=>{
 const {store,storage}=setup(),folder=store.create('favorite',null,'A');const record={source:'s',comicId:'c',deleted:false};storage.set('reader-favorite:v1:["s","c"]',JSON.stringify(record));store.copyFavorite(folder.syncId,'s:c');
 deleteFavoriteBatch(store,{folderIds:[folder.syncId],comics:[{source:'s',comicId:'c'}],from:null});assert.equal(store.children('favorite').length,0);assert.equal(store.allLinks('favorite').length,0);assert.equal(JSON.parse(storage.getString('reader-favorite:v1:["s","c"]')!).deleted,true);
});
test('批量复制到多个目标，去重并在任何目标无效时先拒绝',async()=>{
 const {copyFavoriteBatchToTargets}=await import('../src/reader/favoriteShelfBatch');const {store}=setup();
 const source=store.create('favorite',null,'源'),child=store.create('favorite',source.syncId,'子'),a=store.create('favorite',null,'甲'),b=store.create('favorite',null,'乙');
 const selection={folderIds:[source.syncId],comics:[{source:'s',comicId:'c'}],from:null};
 assert.throws(()=>copyFavoriteBatchToTargets(store,selection,[a.syncId,child.syncId]),/自身或子目录/);assert.equal(store.children('favorite',a.syncId).length,0);
 copyFavoriteBatchToTargets(store,selection,[a.syncId,b.syncId,a.syncId]);assert.equal(store.children('favorite',a.syncId).length,1);assert.equal(store.children('favorite',b.syncId).length,1);assert.equal(store.links('favorite',a.syncId).length,1);assert.equal(store.links('favorite',b.syncId).length,1);
});
test('漫画移动到多个目标，原目录目标跳过；目录不允许多目标',async()=>{
 const {moveFavoriteBatchToTargets}=await import('../src/reader/favoriteShelfBatch');const {store}=setup(),a=store.create('favorite',null,'A'),b=store.create('favorite',null,'B');
 const selection={folderIds:[],comics:[{source:'s',comicId:'c'}],from:null};
 moveFavoriteBatchToTargets(store,selection,[a.syncId,b.syncId]);assert.deepEqual(store.allLinks('favorite').map(x=>x.folderSyncId).sort(),[a.syncId,b.syncId].sort());
 moveFavoriteBatchToTargets(store,{...selection,from:a.syncId},[a.syncId,null]);assert.equal(store.links('favorite',a.syncId).length,0);assert.equal(store.links('favorite').length,1);assert.equal(store.links('favorite',b.syncId).length,1);
 assert.throws(()=>moveFavoriteBatchToTargets(store,{...selection,folderIds:[a.syncId]},[null,b.syncId]),/只能移动到一个目标/);
});
test('多目标移动在目标不存在时不改写来源',async()=>{
 const {moveFavoriteBatchToTargets}=await import('../src/reader/favoriteShelfBatch');const {store}=setup(),a=store.create('favorite',null,'A');store.addComic('favorite',null,'s:c');
 assert.throws(()=>moveFavoriteBatchToTargets(store,{folderIds:[],comics:[{source:'s',comicId:'c'}],from:null},[a.syncId,'missing']),/不可用/);assert.equal(store.links('favorite').length,1);assert.equal(store.links('favorite',a.syncId).length,0);
});
test('原目录在目标前后均跳过；仅选原目录保持不变',async()=>{
 const {moveFavoriteBatchToTargets}=await import('../src/reader/favoriteShelfBatch');
 for(const originFirst of [true,false]){const {store}=setup(),a=store.create('favorite',null,'A');store.addComic('favorite',null,'s:c');
 const selection={folderIds:[],comics:[{source:'s',comicId:'c'}],from:null};
 moveFavoriteBatchToTargets(store,selection,originFirst?[null,a.syncId]:[a.syncId,null]);
 assert.equal(store.links('favorite').length,0);assert.equal(store.links('favorite',a.syncId).length,1);
 }
 const {store}=setup();store.addComic('favorite',null,'s:c');moveFavoriteBatchToTargets(store,{folderIds:[],comics:[{source:'s',comicId:'c'}],from:null},[null]);assert.equal(store.links('favorite').length,1);
});
