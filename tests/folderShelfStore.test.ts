import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {snapshotExpandedReaderSync} from '../src/sync/planExpandedReaderSync';
function setup(){const data=new Map<string,string>();let id=0,time=100;const storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);},getAllKeys:()=>[...data.keys()]};return {data,storage,store:new FolderShelfStore(storage,'device',()=>`folder-${++id}`,()=>time++)};}
test('文件夹分层、重命名和漫画链接保留同步身份及版本',()=>{
 const {storage,store}=setup(),parent=store.create('favorite',null,' 收藏 '),child=store.create('favorite',parent.syncId,'子目录');
 store.addComic('favorite',child.syncId,'source:comic');store.addComic('favorite',child.syncId,'source:comic');
 store.rename('favorite',parent.syncId,'新名称');
 assert.equal(store.children('favorite')[0].name,'新名称');assert.equal(store.children('favorite',parent.syncId)[0].syncId,child.syncId);
 assert.equal(store.links('favorite',child.syncId).length,1);
 const snapshot=snapshotExpandedReaderSync(storage);assert.equal(snapshot.folders.length,2);assert.equal(snapshot.links.length,1);
 assert.deepEqual(JSON.parse(snapshot.folders.find(item=>item.syncId===parent.syncId)!.versionVectorJson),{device:2});
});
test('拒绝重名、无效名称和跨类型目录，不写坏原数据',()=>{
 const {data,store}=setup(),folder=store.create('favorite',null,'A'),before=data.get('reader:sync:folder-links:v1');
 assert.throws(()=>store.create('favorite',null,'A'),/已存在/);assert.throws(()=>store.create('favorite',null,'a/b'),/不能包含/);
 assert.throws(()=>store.addComic('history',folder.syncId,'s:c'),/不可用/);assert.equal(data.get('reader:sync:folder-links:v1'),before);
});
test('重新创建已删除目录保留同步身份并递增版本',()=>{
 const {data,store}=setup(),folder=store.create('favorite',null,'A'),key='reader:sync:folder-links:v1';
 const value=JSON.parse(data.get(key)!);value.folders[0].deletedAt=101;data.set(key,JSON.stringify(value));
 const restored=store.create('favorite',null,'A');assert.equal(restored.syncId,folder.syncId);assert.equal(restored.deletedAt,null);assert.equal(JSON.parse(restored.versionVectorJson).device,2);
});
test('移动目录保留后代身份，阻止移动到子目录或覆盖同名目录',()=>{
 const {data,store}=setup(),a=store.create('favorite',null,'A'),child=store.create('favorite',a.syncId,'child'),b=store.create('favorite',null,'B');
 store.addComic('favorite',child.syncId,'s:c');const before=data.get('reader:sync:folder-links:v1');
 assert.throws(()=>store.moveFolder('favorite',a.syncId,child.syncId),/自身或子目录/);assert.equal(data.get('reader:sync:folder-links:v1'),before);
 store.moveFolder('favorite',a.syncId,b.syncId);assert.equal(store.children('favorite',b.syncId)[0].syncId,a.syncId);assert.equal(store.links('favorite',child.syncId)[0].comicUniqueKey,'s:c');
 store.create('favorite',null,'A');assert.throws(()=>store.moveFolder('favorite',a.syncId,null),/已存在/);
});
test('复制目录树和漫画链接，重名自动加序号并创建新身份',()=>{
 const {data,storage,store}=setup(),a=store.create('favorite',null,'A'),child=store.create('favorite',a.syncId,'子目录');
 store.addComic('favorite',child.syncId,'s:c');const before=data.get('reader:sync:folder-links:v1');
 assert.throws(()=>store.copyFolder('favorite',a.syncId,child.syncId),/自身或子目录/);assert.equal(data.get('reader:sync:folder-links:v1'),before);
 const copy=store.copyFolder('favorite',a.syncId,null)!;assert.equal(copy.name,'A (2)');assert.notEqual(copy.syncId,a.syncId);
 const copiedChild=store.children('favorite',copy.syncId)[0];assert.notEqual(copiedChild.syncId,child.syncId);assert.equal(store.links('favorite',copiedChild.syncId)[0].comicUniqueKey,'s:c');
 const snapshot=snapshotExpandedReaderSync(storage);assert.equal(snapshot.folders.length,4);assert.equal(snapshot.links.length,2);
});
test('移动漫画先建立目标链接，收藏保留墓碑，下载移除旧链接',()=>{
 const {storage,store}=setup(),to=store.create('favorite',null,'目标');store.addComic('favorite',null,'s:c');
 store.moveComic('favorite',null,to.syncId,'s:c');assert.equal(store.links('favorite').length,0);assert.equal(store.links('favorite',to.syncId)[0].comicUniqueKey,'s:c');
 let snapshot=snapshotExpandedReaderSync(storage);assert.equal(snapshot.links.find(item=>item.folderSyncId===null)!.deletedAt!==null,true);
 const download=store.create('download',null,'下载');store.addComic('download',null,'s:d');store.moveComic('download',null,download.syncId,'s:d');
 snapshot=snapshotExpandedReaderSync(storage);assert.equal(snapshot.links.filter(item=>item.typeData==='download').length,1);assert.equal(store.links('download',download.syncId)[0].comicUniqueKey,'s:d');
});
test('复制旧版无链接收藏时根目录和目标目录均可见',async()=>{
 const {store}=setup(),folder=store.create('favorite',null,'A');
 const {favoriteShelfItems}=await import('../src/reader/favoriteShelfItems');
 const item={source:'p',comicId:'c',title:'漫画',description:'',cover:{},creator:{},titleMeta:[],metadata:[],createdAt:'',updatedAt:'',deleted:false};
 assert.equal(favoriteShelfItems([item],store.allLinks('favorite'),null).length,1);
 store.copyFavorite(folder.syncId,'p:c');const links=store.allLinks('favorite');
 assert.equal(favoriteShelfItems([item],links,null).length,1);assert.equal(favoriteShelfItems([item],links,folder.syncId).length,1);
});
test('删除目录时保留其他目录仍引用的收藏，并对最后链接取消收藏',async()=>{
 const {RecoverableBatchStorage}=await import('../src/sync/recoverableBatch');
 const values=new Map<string,string>();const raw={getString:(k:string)=>values.get(k),getAllKeys:()=>[...values.keys()],set:(k:string,v:string)=>{values.set(k,v);}};
 const storage=new RecoverableBatchStorage(raw);let id=0;const store=new FolderShelfStore(storage,'device',()=>`f${++id}`,()=>1000);
 const a=store.create('favorite',null,'A'),child=store.create('favorite',a.syncId,'child');
 const item=(id:string)=>({source:'p',comicId:id,title:id,description:'',cover:{},creator:{},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z',deleted:false});
 storage.set('reader-favorite:v1:["p","shared"]',JSON.stringify(item('shared')));storage.set('reader-favorite:v1:["p","only"]',JSON.stringify(item('only')));
 store.addComic('favorite',null,'p:shared');store.addComic('favorite',child.syncId,'p:shared');store.addComic('favorite',child.syncId,'p:only');
 store.deleteFavoriteFolder(a.syncId);
 assert.equal(store.children('favorite').length,0);assert.equal(store.links('favorite')[0].comicUniqueKey,'p:shared');
 assert.equal(JSON.parse(storage.getString('reader-favorite:v1:["p","shared"]')!).deleted,false);
 assert.equal(JSON.parse(storage.getString('reader-favorite:v1:["p","only"]')!).deleted,true);
 store.removeFavorite('p','shared');assert.equal(store.allLinks('favorite').length,0);assert.equal(JSON.parse(storage.getString('reader-favorite:v1:["p","shared"]')!).deleted,true);
});
test('删除中断后预写批次恢复目录和收藏状态',async()=>{
 const {RecoverableBatchStorage}=await import('../src/sync/recoverableBatch');const values=new Map<string,string>();let fail=false;
 const raw={getString:(k:string)=>values.get(k),getAllKeys:()=>[...values.keys()],set:(k:string,v:string)=>{if(fail&&k.startsWith('reader-favorite:')){fail=false;throw new Error('模拟中断');}values.set(k,v);}};
 const storage=new RecoverableBatchStorage(raw),store=new FolderShelfStore(storage,'d',()=> 'f',()=>1000),folder=store.create('favorite',null,'A');
 storage.set('reader-favorite:v1:["p","c"]',JSON.stringify({source:'p',comicId:'c',deleted:false}));store.addComic('favorite',folder.syncId,'p:c');
 fail=true;assert.throws(()=>store.deleteFavoriteFolder(folder.syncId),/模拟中断/);
 const restored=new RecoverableBatchStorage(raw);assert.equal(JSON.parse(restored.getString('reader-favorite:v1:["p","c"]')!).deleted,true);
 assert.equal(new FolderShelfStore(restored,'d',()=> 'x',()=>1000).children('favorite').length,0);
});
test('重命名冲突或非法名称保留原目录与链接',()=>{
 const {data,store}=setup(),a=store.create('favorite',null,'A'),b=store.create('favorite',null,'B');store.addComic('favorite',a.syncId,'p:c');
 const before=data.get('reader:sync:folder-links:v1');
 assert.throws(()=>store.rename('favorite',a.syncId,'B'),/已存在/);assert.throws(()=>store.rename('favorite',a.syncId,'a/b'),/不能包含/);
 assert.equal(data.get('reader:sync:folder-links:v1'),before);assert.equal(store.links('favorite',a.syncId)[0].comicUniqueKey,'p:c');assert.equal(store.children('favorite').find(item=>item.syncId===b.syncId)?.name,'B');
});
test('移动旧版无链接收藏到子目录及移回根目录',async()=>{
 const {store}=setup(),folder=store.create('favorite',null,'A'),{favoriteShelfItems}=await import('../src/reader/favoriteShelfItems');
 const item={source:'p',comicId:'c',title:'漫画',description:'',cover:{},creator:{},titleMeta:[],metadata:[],createdAt:'',updatedAt:'',deleted:false};
 store.moveComic('favorite',null,folder.syncId,'p:c');let links=store.allLinks('favorite');
 assert.equal(favoriteShelfItems([item],links,null).length,0);assert.equal(favoriteShelfItems([item],links,folder.syncId).length,1);
 store.moveComic('favorite',folder.syncId,null,'p:c');links=store.allLinks('favorite');
 assert.equal(favoriteShelfItems([item],links,null).length,1);assert.equal(favoriteShelfItems([item],links,folder.syncId).length,0);
});
test('移除当前目录链接只在最后引用时取消收藏，兼容旧根收藏',async()=>{
 const {RecoverableBatchStorage}=await import('../src/sync/recoverableBatch');const values=new Map<string,string>();
 const raw={getString:(k:string)=>values.get(k),getAllKeys:()=>[...values.keys()],set:(k:string,v:string)=>{values.set(k,v);}},storage=new RecoverableBatchStorage(raw);
 const store=new FolderShelfStore(storage,'d',()=> 'f',()=>1000),folder=store.create('favorite',null,'A'),key='reader-favorite:v1:["p","c"]';
 const item={source:'p',comicId:'c',deleted:false};storage.set(key,JSON.stringify(item));store.copyFavorite(folder.syncId,'p:c');
 store.removeFavoriteLink(folder.syncId,'p','c');assert.equal(store.links('favorite').length,1);assert.equal(JSON.parse(storage.getString(key)!).deleted,false);
 store.removeFavoriteLink(null,'p','c');assert.equal(store.allLinks('favorite').length,0);assert.equal(JSON.parse(storage.getString(key)!).deleted,true);
 const legacy='reader-favorite:v1:["p","legacy"]';storage.set(legacy,JSON.stringify({...item,comicId:'legacy'}));store.removeFavoriteLink(null,'p','legacy');assert.equal(JSON.parse(storage.getString(legacy)!).deleted,true);
});

test('同级排序保留顺序，去重并忽略跨目录 ID，仅修改变化的版本',()=>{
 const {store,storage}=setup();
 const a=store.create('favorite',null,'A'),b=store.create('favorite',null,'B'),c=store.create('favorite',null,'C');
 const child=store.create('favorite',a.syncId,'child');
 const names=(asc=false)=>store.children('favorite',null,asc).map(f=>f.name);
 store.reorder('favorite',null,[b.syncId,b.syncId,child.syncId,'missing',a.syncId]);
 assert.deepEqual(names(),['B','A','C']);
 assert.deepEqual(names(true),['B','A','C']);
 const before=snapshotExpandedReaderSync(storage).folders;
 assert.equal(before.find(f=>f.syncId===c.syncId)?.sortOrder,2);
 assert.equal(before.find(f=>f.syncId===child.syncId)?.sortOrder,undefined);
 store.reorder('favorite',null,[b.syncId,a.syncId,c.syncId]);
 assert.deepEqual(snapshotExpandedReaderSync(storage).folders,before);
 store.create('favorite',null,'D');
 assert.deepEqual(names(),['B','A','C','D']);
 store.reorder('favorite',null,null);
 assert.deepEqual(names(),['D','C','B','A']);
 assert.deepEqual(names(true),['A','B','C','D']);
});

test('下载目录移动后清除原顺序，不改动收藏目录',()=>{
 const {store}=setup(),a=store.create('download',null,'A'),b=store.create('download',null,'B');
 store.create('favorite',null,'A');
 store.reorder('download',null,[a.syncId,b.syncId]);
 assert.equal(store.children('download')[0].name,'A');
 store.moveFolder('download',a.syncId,b.syncId);
 assert.equal(store.children('download',b.syncId)[0].sortOrder,null);
 assert.equal(store.children('favorite')[0].sortOrder,undefined);
});
