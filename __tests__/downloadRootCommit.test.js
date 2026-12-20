import {OfflineLibrary} from '../src/reader/offlineLibrary';
import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {downloadCleanupChange} from '../src/reader/downloadDeleteJournal';

function fixture(){const values=new Map();let fail=false;const raw={getString:key=>values.get(key),set:(key,value)=>{if(fail&&key.startsWith('reader-download:v1:')){fail=false;throw Error('模拟中断');}values.set(key,value);},getAllKeys:()=>[...values.keys()]},storage=new RecoverableBatchStorage(raw);let next=0;const shelf=new FolderShelfStore(storage,'device',()=>`f${++next}`,()=>1000),library=new OfflineLibrary(storage,(record,expected)=>shelf.saveDownloadedRecord(record,expected));const save=(id,date='2026-01-01T00:00:00Z')=>library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter:{id,name:id,order:1,groupTitle:'',extern:{}},snapshot:{epId:id,epName:id,length:1,epPages:'1',docs:[{id:'p',path:id,originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}},new Date(date));return {storage,raw,shelf,library,save,interrupt:()=>{fail=true;}};}

test('新下载创建根链接，移动到子目录后下载新章节重新创建根链接并保留子目录',()=>{
 const {shelf,library,save}=fixture();save('a');const original=shelf.links('download',null)[0];save('same','2026-01-15T00:00:00Z');expect(shelf.links('download',null)[0].createdAt).toBe(original.createdAt);const folder=shelf.create('download',null,'目录');shelf.moveComic('download',null,folder.syncId,'s:c');
 expect(shelf.links('download',null)).toEqual([]);save('b','2026-02-01T00:00:00Z');expect(shelf.links('download',null)).toHaveLength(1);expect(shelf.links('download',folder.syncId)).toHaveLength(1);expect(library.get('s','c').chapters.map(item=>item.chapter.id)).toEqual(['a','same','b']);
});
test('写入中断后恢复章节与根链接，清理待完成时不允许写入新记录',()=>{
 const {shelf,library,save,interrupt,storage,raw}=fixture();interrupt();expect(()=>save('a')).toThrow('模拟中断');const recovered=new RecoverableBatchStorage(raw),nextShelf=new FolderShelfStore(recovered,'device',()=> 'next',()=>1000),nextLibrary=new OfflineLibrary(recovered);
 expect(nextLibrary.get('s','c').chapters).toHaveLength(1);expect(nextShelf.links('download',null)).toHaveLength(1);
 storage.set('reader-download:v1:["s","c"]','');storage.commit([downloadCleanupChange(storage,{source:'s',comicId:'c'})]);expect(()=>save('b')).toThrow('未完成的下载清理');expect(library.get('s','c')).toBeNull();expect(shelf.links('download',null)).toHaveLength(1);
});
