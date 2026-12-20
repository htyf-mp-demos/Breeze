import {ComicImportStageCleanup} from '../src/reader/comicImportStageCleanup';
const one='11111111-1111-1111-1111-111111111111',two='22222222-2222-2222-2222-222222222222';
function fixture(){const values=new Map(),files=new Set(),storage={getString:key=>values.get(key),set:(key,value)=>values.set(key,value)},remove=jest.fn(async id=>{files.delete(id);});return {values,files,storage,remove,tracker:new ComicImportStageCleanup(storage,remove)};}
test('中断后仅清理已登记目录，活跃导入不受恢复影响',async()=>{
 const f=fixture();f.tracker.begin(one);f.files.add(one);const restarted=new ComicImportStageCleanup(f.storage,f.remove);restarted.begin(two);f.files.add(two);
 expect(await restarted.recover()).toBe(0);expect(f.files.has(one)).toBe(false);expect(f.files.has(two)).toBe(true);await restarted.finish(two);expect(f.files.size).toBe(0);
});
test('清理失败保留登记，稍后恢复重试',async()=>{
 const f=fixture();f.tracker.begin(one);f.files.add(one);f.remove.mockRejectedValueOnce(Error('busy'));await expect(f.tracker.finish(one)).rejects.toThrow('busy');
 expect(await f.tracker.recover()).toBe(0);expect(f.files.size).toBe(0);expect(f.remove).toHaveBeenCalledTimes(2);
});
test('清理中不能重新登记同一个目录，其他新导入不受影响',async()=>{
 const f=fixture();f.tracker.begin(one);f.files.add(one);let resolve;f.remove.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 const restarted=new ComicImportStageCleanup(f.storage,f.remove),pending=restarted.recover();expect(()=>restarted.begin(one)).toThrow('已登记');restarted.begin(two);f.files.add(two);resolve();await pending;expect(f.files.has(two)).toBe(true);await restarted.finish(two);
});
test('拒绝损坏和路径穿越记录，不执行文件删除',async()=>{
 const f=fixture();f.values.set('reader:comic-import:staging:v1',JSON.stringify(['../other']));await expect(f.tracker.recover()).rejects.toThrow('损坏');expect(f.remove).not.toHaveBeenCalled();
});
test('重启恢复只删除登记的实际目录，保留其他缓存',async()=>{
 const fs=require('fs/promises'),os=require('os'),path=require('path'),root=await fs.mkdtemp(path.join(os.tmpdir(),'breeze-stage-test-'));
 try{
  const f=fixture(),remove=async id=>fs.rm(path.join(root,id),{recursive:true,force:true}),first=new ComicImportStageCleanup(f.storage,remove);
  first.begin(one);await fs.mkdir(path.join(root,one));await fs.writeFile(path.join(root,one,'page'),'data');await fs.mkdir(path.join(root,'unrelated'));
  const restarted=new ComicImportStageCleanup(f.storage,remove);expect(await restarted.recover()).toBe(0);expect(await fs.readdir(root)).toEqual(['unrelated']);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
