import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {OfflineLibrary} from '../src/reader/offlineLibrary';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {comicImportJournalKey} from '../src/reader/comicImportTransactionAdapter';

function fixture(){const data=new Map(),raw={getString:key=>data.get(key),set:(key,value)=>data.set(key,value),getAllKeys:()=>[...data.keys()]},storage=new RecoverableBatchStorage(raw);let next=0;const shelf=new FolderShelfStore(storage,'device',()=>`f${++next}`,()=>1000),library=new OfflineLibrary(storage);const save=id=>library.saveChapter({source:'s',comicId:id,title:id,chapter:{id:'ep',name:'一',order:1,groupTitle:'',extern:{}},snapshot:{epId:'ep',epName:'一',length:1,epPages:'1',docs:[{id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}});return {data,storage,shelf,library,save};}

test('提交目录删除时共同移除孤立下载记录和链接，保留共享下载',()=>{
 const {shelf,library,save}=fixture();save('shared');save('only');const folder=shelf.create('download',null,'目录');
 shelf.copyDownload(null,folder.syncId,'s:shared');shelf.moveComic('download',null,folder.syncId,'s:only');
 const plan=shelf.prepareDownloadDeletion(library.list(),{from:null,folderIds:[folder.syncId],comics:[]});
 expect(library.get('s','only')).not.toBeNull();expect(plan.orphanComics).toEqual([{source:'s',comicId:'only'}]);plan.commit();
 expect(shelf.children('download',null)).toEqual([]);expect(library.get('s','only')).toBeNull();expect(library.get('s','shared')).not.toBeNull();expect(shelf.allLinks('download').map(link=>link.comicUniqueKey)).toEqual(['s:shared']);
});
test('规划后记录变化时拒绝提交，保留目录和下载',()=>{
 const {shelf,library,save}=fixture();save('only');const folder=shelf.create('download',null,'目录');shelf.moveComic('download',null,folder.syncId,'s:only');
 const plan=shelf.prepareDownloadDeletion(library.list(),{from:null,folderIds:[folder.syncId],comics:[]});save('only');
 // 确保快照发生变化，而不是依赖同一毫秒的保存时间。
 library.updateMetadata('s','only',{description:'changed',cover:{},creator:{},titleMeta:[],metadata:[]});
 expect(()=>plan.commit()).toThrow('同步数据已变化');expect(shelf.children('download',null)).toHaveLength(1);expect(library.get('s','only')).not.toBeNull();
});
test('规划后导入开始时拒绝删除索引，保留下载及文件夹',()=>{
 const {data,shelf,library,save}=fixture();save('only');const folder=shelf.create('download',null,'目录');shelf.moveComic('download',null,folder.syncId,'s:only');
 const plan=shelf.prepareDownloadDeletion(library.list(),{from:null,folderIds:[folder.syncId],comics:[]});data.set(comicImportJournalKey({source:'s',comicId:'only'}),'pending');
 expect(()=>plan.commit()).toThrow('同步数据已变化');expect(library.get('s','only')).not.toBeNull();expect(shelf.children('download',null)).toHaveLength(1);
});
