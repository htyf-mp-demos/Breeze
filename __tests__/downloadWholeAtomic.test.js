import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {OfflineLibrary,removeOfflineChapter} from '../src/reader/offlineLibrary';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {pendingDownloadCleanups} from '../src/reader/downloadDeleteJournal';
import {comicImportJournalKey} from '../src/reader/comicImportTransactionAdapter';

function setup(){const values=new Map();let fail=false;const raw={getString:key=>values.get(key),set:(key,value)=>{if(fail&&key.startsWith('reader-download:v1:')){fail=false;throw Error('模拟中断');}values.set(key,value);},getAllKeys:()=>[...values.keys()]};const storage=new RecoverableBatchStorage(raw),shelf=new FolderShelfStore(storage,'device',()=> 'f',()=>1000),library=new OfflineLibrary(storage);const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}};library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter,snapshot:{epId:'ep',epName:'一',length:1,epPages:'1',docs:[{id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}});const folder=shelf.create('download',null,'目录');shelf.addComic('download',folder.syncId,'s:c');return {values,raw,storage,shelf,library,folder,interrupt:()=>{fail=true;}};}

test('最后一章和所有目录链接在文件清理前一起删除',async()=>{
 const {shelf,library,folder}=setup(),removeWhole=jest.fn(async()=>{expect(library.get('s','c')).toBeNull();expect(shelf.allLinks('download')).toEqual([]);});
 await removeOfflineChapter({library,source:'s',comicId:'c',chapterId:'ep',pathFor:()=>'',removeWholeIndex:()=>shelf.removeLastDownloadRecord('s','c','ep'),removeWhole,removeFile:async()=>{}});
 expect(removeWhole).toHaveBeenCalledTimes(1);expect(shelf.children('download',null).map(f=>f.syncId)).toEqual([folder.syncId]);
});
test('批次中途故障后恢复同时完成记录和链接删除',()=>{
 const {raw,shelf,interrupt}=setup();interrupt();expect(()=>shelf.removeLastDownloadRecord('s','c','ep')).toThrow('模拟中断');
 const recovered=new RecoverableBatchStorage(raw),nextShelf=new FolderShelfStore(recovered,'device',()=> 'new',()=>1001),nextLibrary=new OfflineLibrary(recovered);
 expect(nextLibrary.get('s','c')).toBeNull();expect(nextShelf.allLinks('download')).toEqual([]);expect(pendingDownloadCleanups(recovered)).toEqual([{source:'s',comicId:'c'}]);
});
test('章节已变化时不删除记录和链接',()=>{
 const {shelf,library}=setup();expect(()=>shelf.removeLastDownloadRecord('s','c','wrong')).toThrow('下载章节已变化');expect(library.get('s','c')).not.toBeNull();expect(shelf.allLinks('download')).toHaveLength(1);
});
test('导入检查点未恢复时禁止删除最后一章及变更元数据',()=>{
 const {values,shelf,library}=setup(),key=comicImportJournalKey({source:'s',comicId:'c'});values.set(key,'pending');
 expect(()=>shelf.removeLastDownloadRecord('s','c','ep')).toThrow('导入尚未恢复');library.updateMetadata('s','c',{description:'changed',cover:{},creator:{},titleMeta:[],metadata:[]});expect(library.get('s','c').comicMetadata).toBeUndefined();expect(shelf.allLinks('download')).toHaveLength(1);
});
test('旧记录的损坏章节不阻碍删除最后一个有效章节；多个有效章节仍拒绝整本删除',()=>{
 const {values,shelf,library}=setup(),key=[...values.keys()].find(k=>k.startsWith('reader-download:v1:')),stored=JSON.parse(values.get(key));
 stored.chapters.push({chapter:{id:'broken'},snapshot:{docs:[]}});values.set(key,JSON.stringify(stored));expect(library.get('s','c').chapters).toHaveLength(1);
 shelf.removeLastDownloadRecord('s','c','ep');expect(library.get('s','c')).toBeNull();expect(shelf.allLinks('download')).toEqual([]);
 const second=setup(),secondKey=[...second.values.keys()].find(k=>k.startsWith('reader-download:v1:')),record=JSON.parse(second.values.get(secondKey));record.chapters.push({...record.chapters[0],chapter:{...record.chapters[0].chapter,id:'other'}});second.values.set(secondKey,JSON.stringify(record));
 expect(()=>second.shelf.removeLastDownloadRecord('s','c','ep')).toThrow('下载章节已变化');expect(second.library.get('s','c').chapters).toHaveLength(2);expect(second.shelf.allLinks('download')).toHaveLength(1);
});
