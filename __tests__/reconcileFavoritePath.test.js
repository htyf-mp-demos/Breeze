import {reconcileFavoritePath} from '../src/reader/reconcileFavoritePath';
import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';

test('同步后保留有效路径并更新远端重命名',()=>{
 const children=parent=>parent===null?[{syncId:'a',name:'新名字'}]:parent==='a'?[{syncId:'b',name:'子目录'}]:[];
 expect(reconcileFavoritePath([{id:'a',name:'旧名字'},{id:'b',name:'子目录'}],children)).toEqual([{id:'a',name:'新名字'},{id:'b',name:'子目录'}]);
});
test('与实际收藏存储交互时正确反映重命名及删除',()=>{
 const values=new Map();let id=0;const storage=new RecoverableBatchStorage({getString:key=>values.get(key),set:(key,value)=>values.set(key,value),getAllKeys:()=>[...values.keys()]});
 const store=new FolderShelfStore(storage,'device',()=>`f${++id}`,()=>1000),parent=store.create('favorite',null,'原名'),child=store.create('favorite',parent.syncId,'子目录');
 const path=[{id:parent.syncId,name:parent.name},{id:child.syncId,name:child.name}],read=id=>store.children('favorite',id);
 store.rename('favorite',parent.syncId,'新名');expect(reconcileFavoritePath(path,read).map(item=>item.name)).toEqual(['新名','子目录']);
 store.deleteFavoriteFolder(child.syncId);expect(reconcileFavoritePath(path,read)).toEqual([{id:parent.syncId,name:'新名'}]);
});
test('同步删除或移动目录后截断到仍有效的父级',()=>{
 const children=parent=>parent===null?[{syncId:'a',name:'父目录'}]:[];
 expect(reconcileFavoritePath([{id:'a',name:'父目录'},{id:'b',name:'失效目录'},{id:'c',name:'子目录'}],children)).toEqual([{id:'a',name:'父目录'}]);
 expect(reconcileFavoritePath([{id:'gone',name:'失效目录'}],children)).toEqual([]);
});
