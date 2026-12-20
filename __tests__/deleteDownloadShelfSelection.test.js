import {deleteDownloadShelfSelection} from '../src/reader/deleteDownloadShelfSelection';
test('先取得所有锁并取消下载，再提交数据及清理文件',async()=>{
 const events=[],orphans=[{source:'s',comicId:'b'},{source:'s',comicId:'a'}],store={prepareDownloadDeletion:()=>({orphanComics:orphans,commit:()=>events.push('commit')})};
 const queue={withComicDeletion:async(_s,id,action)=>{events.push(`lock:${id}`);try{return await action(async()=>events.push(`cancel:${id}`));}finally{events.push(`unlock:${id}`);}}};
 await deleteDownloadShelfSelection({store,items:[],selection:{from:null,folderIds:[],comics:[]},queue,removeFiles:async({comicId})=>events.push(`files:${comicId}`)});
 expect(events).toEqual(['lock:a','lock:b','cancel:a','cancel:b','commit','files:a','files:b','unlock:b','unlock:a']);
});
test('任务取消失败不提交；清理失败时继续清理并说明数据已删除',async()=>{
 let commit=jest.fn(),remove=jest.fn(),store={prepareDownloadDeletion:()=>({orphanComics:[{source:'s',comicId:'a'},{source:'s',comicId:'b'}],commit})};
 let queue={withComicDeletion:async(_s,_id,action)=>action(async()=>{throw Error('取消失败');})};
 await expect(deleteDownloadShelfSelection({store,items:[],selection:{from:null,folderIds:[],comics:[]},queue,removeFiles:remove})).rejects.toThrow('取消失败');expect(commit).not.toHaveBeenCalled();expect(remove).not.toHaveBeenCalled();
 queue={withComicDeletion:async(_s,_id,action)=>action(async()=>{})};remove=jest.fn(async item=>{if(item.comicId==='a')throw Error('磁盘故障');});
 await expect(deleteDownloadShelfSelection({store,items:[],selection:{from:null,folderIds:[],comics:[]},queue,removeFiles:remove})).rejects.toThrow('下载记录已删除');expect(commit).toHaveBeenCalledTimes(1);expect(remove).toHaveBeenCalledTimes(2);
});
