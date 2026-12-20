import {downloadCleanupChange,pendingDownloadCleanups,runPendingDownloadCleanup} from '../src/reader/downloadDeleteJournal';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';

function fixture(){const values=new Map(),raw={getString:key=>values.get(key),set:(key,value)=>values.set(key,value),getAllKeys:()=>[...values.keys()]};return {values,storage:new RecoverableBatchStorage(raw)};}
test('删除批次留下清理记录，失败后保留并在重试成功后清除',async()=>{
 const {storage}=fixture(),id={source:'s',comicId:'c'};storage.commit([downloadCleanupChange(storage,id)]);
 await expect(runPendingDownloadCleanup(storage,id,async()=>{throw Error('磁盘失败');})).rejects.toThrow('磁盘失败');expect(pendingDownloadCleanups(storage)).toEqual([id]);
 const remove=jest.fn(async()=>{});expect(await runPendingDownloadCleanup(storage,id,remove)).toBe(true);expect(pendingDownloadCleanups(storage)).toEqual([]);expect(await runPendingDownloadCleanup(storage,id,remove)).toBe(false);expect(remove).toHaveBeenCalledTimes(1);
});
test('存在任何原始下载记录时不清理，避免损坏记录或新下载被误删',async()=>{
 const {storage}=fixture(),id={source:'s',comicId:'c'};storage.commit([downloadCleanupChange(storage,id)]);storage.set('reader-download:v1:["s","c"]','坏数据');const remove=jest.fn();
 await expect(runPendingDownloadCleanup(storage,id,remove)).rejects.toThrow('下载记录仍存在');expect(remove).not.toHaveBeenCalled();expect(pendingDownloadCleanups(storage)).toEqual([id]);
});
test('损坏或身份不匹配的清理记录不执行文件操作',async()=>{
 const {storage}=fixture(),id={source:'s',comicId:'c'},change=downloadCleanupChange(storage,id);storage.set(change.key,JSON.stringify({source:'s',comicId:'other'}));const remove=jest.fn();
 expect(()=>pendingDownloadCleanups(storage)).toThrow('下载清理记录损坏');await expect(runPendingDownloadCleanup(storage,id,remove)).rejects.toThrow('下载清理记录损坏');expect(remove).not.toHaveBeenCalled();
});
