import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {copyDownloadBatchToTargets,moveDownloadBatchToTargets} from '../src/reader/downloadShelfBatch';

function setup(){const data=new Map();let id=0;return new FolderShelfStore({getString:key=>data.get(key),set:(key,value)=>data.set(key,value)},'device',()=>`f${++id}`,()=>1000);}
test('批量复制旧下载至多个目录并保留根目录',()=>{
 const store=setup(),a=store.create('download',null,'A'),b=store.create('download',null,'B');
 copyDownloadBatchToTargets(store,{folderIds:[],comics:[{source:'s',comicId:'c'}],from:null},[a.syncId,b.syncId]);
 expect(store.allLinks('download').map(link=>link.folderSyncId).sort()).toEqual([null,a.syncId,b.syncId].sort());
});
test('批量移动可指定多个漫画目标，文件夹多目标被拒绝',()=>{
 const store=setup(),a=store.create('download',null,'A'),b=store.create('download',null,'B');
 moveDownloadBatchToTargets(store,{folderIds:[],comics:[{source:'s',comicId:'c'}],from:null},[a.syncId,b.syncId]);
 expect(store.allLinks('download').map(link=>link.folderSyncId).sort()).toEqual([a.syncId,b.syncId].sort());
 expect(()=>moveDownloadBatchToTargets(store,{folderIds:[a.syncId],comics:[],from:null},[null,b.syncId])).toThrow('文件夹只能移动到一个目标');
});
