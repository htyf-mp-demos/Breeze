import {OfflineLibrary} from '../src/reader/offlineLibrary';

test('下载时间在新章节保存时更新，删除章节不改变；旧记录回退更新时间',()=>{
 const data=new Map(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>data.set(key,value)});
 const save=(id,date)=>library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter:{id,name:id,order:1,groupTitle:'',extern:{}},snapshot:{epId:id,epName:id,length:1,epPages:'1',docs:[{id:'p',path:id,originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}},new Date(date));
 save('a','2026-01-01T00:00:00Z');save('b','2026-02-01T00:00:00Z');
 library.removeChapter('s','c','a',new Date('2026-03-01T00:00:00Z'));
 expect(library.get('s','c')).toMatchObject({updatedAt:'2026-03-01T00:00:00.000Z',downloadedAt:'2026-02-01T00:00:00.000Z'});
 const key=[...data.keys()][0],legacy=JSON.parse(data.get(key));delete legacy.downloadedAt;data.set(key,JSON.stringify(legacy));
 expect(library.get('s','c').downloadedAt).toBe('2026-03-01T00:00:00.000Z');
});
