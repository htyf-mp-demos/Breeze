import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {deleteDownloadedChapter} from '../src/reader/deleteDownloadedChapter';

const chapter={chapter:{id:'ep'}};
test('删除最后一章清除全部下载目录链接，不影响其他类型或漫画',async()=>{
 const values=new Map(),storage={getString:key=>values.get(key),set:(key,value)=>values.set(key,value)},shelf=new FolderShelfStore(storage,'device',()=> 'folder',()=>1000);
 const folder=shelf.create('download',null,'测试');shelf.addComic('download',null,'s:comic');shelf.addComic('download',folder.syncId,'s:comic');shelf.addComic('download',null,'s:other');shelf.addComic('favorite',null,'s:comic');
 let record={chapters:[chapter]},locked=false;const queue={list:()=>[],withComicDeletion:async(_s,_id,action)=>{locked=true;try{return await action(async()=>{});}finally{locked=false;}}};
 await deleteDownloadedChapter({queue,source:'s',comicId:'comic',chapterId:'ep',getRecord:()=>record,remove:async()=>{record=null;return null;},onWholeRemoved:()=>{expect(locked).toBe(true);shelf.removeAllDownloadLinks('s','comic');}});
 expect(shelf.allLinks('download').map(link=>link.comicUniqueKey)).toEqual(['s:other']);expect(shelf.allLinks('favorite')).toHaveLength(1);
 // 重新下载后只创建新的根目录归属，不复活已删除漫画的旧子目录。
 shelf.copyDownload(null,null,'s:comic');expect(shelf.links('download',folder.syncId)).toEqual([]);expect(shelf.links('download',null).map(link=>link.comicUniqueKey)).toContain('s:comic');
});
test('部分章节删除或记录未移除时保留目录链接，清理文件失败仍移除失效链接',async()=>{
 const queue={list:()=>[],withComicDeletion:async(_s,_id,action)=>action(async()=>{})},onWholeRemoved=jest.fn();let record={chapters:[chapter,{chapter:{id:'other'}}]};
 await deleteDownloadedChapter({queue,source:'s',comicId:'c',chapterId:'ep',getRecord:()=>record,remove:async()=>{record={chapters:[{chapter:{id:'other'}}]};return record;},onWholeRemoved});expect(onWholeRemoved).not.toHaveBeenCalled();
 record={chapters:[chapter]};await expect(deleteDownloadedChapter({queue,source:'s',comicId:'c',chapterId:'ep',getRecord:()=>record,remove:async()=>{throw Error('记录未删除');},onWholeRemoved})).rejects.toThrow('记录未删除');expect(onWholeRemoved).not.toHaveBeenCalled();
 await expect(deleteDownloadedChapter({queue,source:'s',comicId:'c',chapterId:'ep',getRecord:()=>record,remove:async()=>{record=null;throw Error('文件清理失败');},onWholeRemoved})).rejects.toThrow('文件清理失败');expect(onWholeRemoved).toHaveBeenCalledTimes(1);
});
