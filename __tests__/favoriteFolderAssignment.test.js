import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {FavoriteStore} from '../src/reader/favoriteStore';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';

function setup(){const data=new Map(),raw={getString:k=>data.get(k),set:(k,v)=>data.set(k,v),getAllKeys:()=>[...data.keys()]},storage=new RecoverableBatchStorage(raw);let id=0;return {data,storage,store:new FolderShelfStore(storage,'device',()=>`folder${++id}`,()=>1000),favorites:new FavoriteStore(storage)};}
const comic={source:'source',comicId:'comic',title:'标题',description:'',cover:{},creator:{},titleMeta:[],metadata:[]};
test('新增和调整多个目录时收藏与链接一起提交并保持创建时间',()=>{
 const {store,favorites}=setup(),a=store.create('favorite',null,'A'),b=store.create('favorite',null,'B');
 expect(store.setFavoriteFolders(comic,[a.syncId,b.syncId])).toBe(true);
 const original=favorites.get('source','comic');expect(original).not.toBeNull();expect(store.allLinks('favorite').map(x=>x.folderSyncId).sort()).toEqual([a.syncId,b.syncId].sort());
 expect(store.setFavoriteFolders(comic,[null,b.syncId])).toBe(false);
 expect(favorites.get('source','comic').createdAt).toBe(original.createdAt);
 expect(store.allLinks('favorite').map(x=>x.folderSyncId)).toEqual(expect.arrayContaining([null,b.syncId]));expect(store.allLinks('favorite')).toHaveLength(2);
});
test('无效目标和空目标不会新增收藏或更改目录',()=>{
 const {store,favorites,data}=setup(),before=new Map(data);
 expect(()=>store.setFavoriteFolders(comic,[])).toThrow('请选择收藏夹');
 expect(()=>store.setFavoriteFolders(comic,['missing'])).toThrow('不可用');
 expect(favorites.get('source','comic')).toBeNull();expect(data).toEqual(before);
});
test('提交中断后恢复收藏本体与目标链接',()=>{
 const data=new Map();let fail=false;const raw={getString:k=>data.get(k),getAllKeys:()=>[...data.keys()],set:(k,v)=>{if(fail&&k.startsWith('reader-favorite:v1:')){fail=false;throw new Error('模拟中断');}data.set(k,v);}};
 const storage=new RecoverableBatchStorage(raw),store=new FolderShelfStore(storage,'d',()=> 'f',()=>1000),folder=store.create('favorite',null,'A');
 fail=true;expect(()=>store.setFavoriteFolders(comic,[folder.syncId])).toThrow('模拟中断');
 const recovered=new RecoverableBatchStorage(raw),after=new FolderShelfStore(recovered,'d',()=> 'g',()=>1000);
 expect(new FavoriteStore(recovered).get('source','comic').title).toBe('标题');expect(after.links('favorite',folder.syncId)).toHaveLength(1);
});
