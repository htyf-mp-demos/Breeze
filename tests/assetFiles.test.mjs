import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AssetFiles} from '../src/storage/assetFiles.ts';
function memory() {
  const files=new Map();
  return {files, size:async p=>files.has(p)?files.get(p).length:null, read:async p=>files.get(p), mkdir:async()=>{}, write:async(p,b)=>{files.set(p,Uint8Array.from(b));},move:async(a,b)=>{files.set(b,files.get(a));files.delete(a);},remove:async p=>{files.delete(p);}};
}
test('先下载后缓存，只返回非空文件', async()=>{
  const fs=memory(); const store=new AssetFiles(fs);
  fs.files.set('/cache',new Uint8Array([3])); fs.files.set('/old',new Uint8Array([1])); fs.files.set('/new',new Uint8Array());
  const found=await store.find([{path:'/new',location:'canonicalDownload'},{path:'/old',location:'legacyDownload'}],'/cache');
  assert.deepEqual(found,{path:'/old',location:'legacyDownload'}); assert.deepEqual(Array.from(await store.read(found)),[1]);
});
test('下载查找依次使用规范下载、规范缓存、旧下载；在线顺序不变',async()=>{
  const fs=memory(),store=new AssetFiles(fs),candidates=[{path:'/new',location:'canonicalDownload'},{path:'/old',location:'legacyDownload'}];
  fs.files.set('/new',Uint8Array.of(1));fs.files.set('/cache',Uint8Array.of(2));fs.files.set('/old',Uint8Array.of(3));
  assert.equal((await store.findForDownload(candidates,'/cache')).path,'/new');
  fs.files.delete('/new');assert.equal((await store.findForDownload(candidates,'/cache')).path,'/cache');
  assert.equal((await store.find(candidates,'/cache')).path,'/old');
  fs.files.delete('/cache');assert.equal((await store.findForDownload(candidates,'/cache')).path,'/old');
  assert.equal(await store.findForDownload(candidates,'/cache',true),null);
});
test('提交完整文件，保留已有内容并清理临时文件',async()=>{
  const fs=memory();const store=new AssetFiles(fs);
  await Promise.all([store.write('/root/img',new Uint8Array([1]),'a/b'),store.write('/root/img',new Uint8Array([2]),'a/b')]);
  assert.deepEqual(Array.from(fs.files.get('/root/img')),[1]); assert.deepEqual([...fs.files.keys()],['/root/img']);
  await assert.rejects(store.write('/root/empty',new Uint8Array()),/空/);
});
test('写入失败清理临时文件并保留原错误',async()=>{
  const fs=memory(); const store=new AssetFiles({...fs,move:async()=>{throw Error('move failed');}});
  await assert.rejects(store.write('/root/img',new Uint8Array([1])),/move failed/);
  assert.equal(fs.files.size,0);
});
test('删除与同路径写入按次序执行，不影响其他文件',async()=>{
  const fs=memory(),store=new AssetFiles(fs);fs.files.set('/root/other',Uint8Array.of(8));
  await Promise.all([store.write('/root/img',Uint8Array.of(1)),store.remove('/root/img')]);
  assert.equal(fs.files.has('/root/img'),false);assert.deepEqual([...fs.files.get('/root/other')],[8]);
  assert.equal(await store.remove('/root/missing'),false);
});
test('迟到的损坏缓存清理不能删除同一路径上已重新写入的图片',async()=>{
 const fs=memory(),store=new AssetFiles(fs),path='/root/img';fs.files.set(path,Uint8Array.of(1));
 const lease=store.watchVersion(path),stale=lease.version;
 assert.equal(await store.remove(path,stale),true);
 await store.write(path,Uint8Array.of(2));
 assert.equal(await store.remove(path,stale),false);
 assert.deepEqual([...fs.files.get(path)],[2]);
 const fresh=store.watchVersion(path);assert.equal(await store.remove(path,fresh.version),true);fresh.release();lease.release();
});
test('最后一个图片使用者离开后释放跟踪，旧令牌不会匹配后续同一路径',async()=>{
 const fs=memory(),store=new AssetFiles(fs),path='/root/img';fs.files.set(path,Uint8Array.of(1));
 const first=store.watchVersion(path),second=store.watchVersion(path);assert.equal(first.version,second.version);
 first.release();first.release();const stale=second.version;second.release();
 const next=store.watchVersion(path);assert.notEqual(next.version,stale);
 assert.equal(await store.remove(path,stale),false);assert.equal(fs.files.has(path),true);
 assert.equal(await store.remove(path,next.version),true);next.release();
 for(let i=0;i<1000;i++)store.watchVersion(`/root/page-${i}`).release();
 assert.equal(store.versions.size,0);
});

test('离线检查只考虑下载位置，空文件不能靠缓存冒充完成',async()=>{
 const fs=memory(),store=new AssetFiles(fs),candidates=[{path:'/download',location:'canonicalDownload'},{path:'/legacy',location:'legacyDownload'}];
 fs.files.set('/cache',Uint8Array.of(1));fs.files.set('/download',new Uint8Array());
 assert.equal(await store.findDownload(candidates),null);
 assert.equal((await store.find(candidates,'/cache')).location,'canonicalCache');
 fs.files.set('/legacy',Uint8Array.of(2));assert.equal((await store.findDownload(candidates)).path,'/legacy');
});

test('空的已有下载文件可在不能覆盖移动的平台上修复',async()=>{
 const fs=memory();fs.files.set('/root/img',new Uint8Array());
 const store=new AssetFiles({...fs,move:async(from,to)=>{if(fs.files.has(to))throw Error('destination exists');await fs.move(from,to);}});
 await store.write('/root/img',Uint8Array.of(7,8));assert.deepEqual([...fs.files.get('/root/img')],[7,8]);assert.deepEqual([...fs.files.keys()],['/root/img']);
});
test('并发写入只把实际创建文件的调用标记为创建者',async()=>{
 const fs=memory(),store=new AssetFiles(fs);
 const results=await Promise.all([store.write('/root/shared',Uint8Array.of(1)),store.write('/root/shared',Uint8Array.of(2))]);
 assert.deepEqual(results,[true,false]);assert.deepEqual([...fs.files.get('/root/shared')],[1]);
});
test('创建检查点在最终文件出现前写入，失败或竞争时撤销新预留',async()=>{
 const fs=memory(),events=[];
 const store=new AssetFiles({...fs,move:async(from,to)=>{events.push('move');await fs.move(from,to);}});
 assert.equal(await store.write('/root/img',Uint8Array.of(1),'',{beforeCreate:()=>{events.push('checkpoint');assert.equal(fs.files.has('/root/img'),false);},undoCreate:()=>events.push('undo')}),true);
 assert.deepEqual(events,['checkpoint','move']);
 const broken=new AssetFiles({...fs,move:async()=>{throw Error('move failed');}});
 await assert.rejects(broken.write('/root/other',Uint8Array.of(1),'',{beforeCreate:()=>events.push('checkpoint2'),undoCreate:()=>events.push('undo')}),/move failed/);
 assert.deepEqual(events,['checkpoint','move','checkpoint2','undo']);
});
test('检查点无法持久化时不提交最终文件',async()=>{
 const fs=memory(),store=new AssetFiles(fs);
 await assert.rejects(store.write('/root/img',Uint8Array.of(1),'',{beforeCreate:()=>{throw Error('存储失败');},undoCreate:()=>{throw Error('不应撤销');}}),/存储失败/);
 assert.equal(fs.files.size,0);
});
