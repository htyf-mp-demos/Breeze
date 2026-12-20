import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {queryDownloadShelf} from '../src/reader/downloadShelfQuery';

test('复制旧下载时保留根目录并增加目标链接，重复复制不重复',()=>{
 const data=new Map();let id=0;const store=new FolderShelfStore({getString:key=>data.get(key),set:(key,value)=>data.set(key,value)},'device',()=>`f${++id}`,()=>1000);
 const folder=store.create('download',null,'目标'),comic={source:'s',comicId:'c',title:'漫画',updatedAt:'2026-01-01T00:00:00Z',chapters:[]};
 store.copyDownload(null,folder.syncId,'s:c');store.copyDownload(null,folder.syncId,'s:c');
 expect(store.links('download',null).map(link=>link.comicUniqueKey)).toEqual(['s:c']);
 expect(store.links('download',folder.syncId).map(link=>link.comicUniqueKey)).toEqual(['s:c']);
 expect(queryDownloadShelf([comic],store.allLinks('download'),null,'','dd',()=>undefined)).toHaveLength(1);
 expect(queryDownloadShelf([comic],store.allLinks('download'),folder.syncId,'','dd',()=>undefined)).toHaveLength(1);
});
test('复制拒绝无效目标且不改变原链接',()=>{
 const data=new Map();const store=new FolderShelfStore({getString:key=>data.get(key),set:(key,value)=>data.set(key,value)},'device',()=> 'f',()=>1000);
 expect(()=>store.copyDownload(null,'missing','s:c')).toThrow();expect(store.allLinks('download')).toEqual([]);
});
