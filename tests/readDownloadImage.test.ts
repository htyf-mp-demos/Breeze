import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DownloadCacheWriteError,readDownloadImage,recoverDownloadWithoutCache} from '../src/reader/readDownloadImage';

test('缓存写入失败后取消不会提交，目标写入失败会向调用方报告',async()=>{
 const controller=new AbortController();let commits=0;
 const common={read:async()=>Uint8Array.of(1),removeCache:async()=>false};
 await assert.rejects(readDownloadImage({...common,load:async()=>{controller.abort();throw new DownloadCacheWriteError(Uint8Array.of(1),Error('缓存'));},commit:async()=>{commits++;},signal:controller.signal}));
 assert.equal(commits,0);
 await assert.rejects(readDownloadImage({...common,load:async()=>{throw new DownloadCacheWriteError(Uint8Array.of(1),Error('缓存'));},commit:async()=>{throw Error('下载目录不可写');}}),/下载目录不可写/);
});

test('规范缓存无法读取时清理并重新查找旧下载',async()=>{
 const calls:string[]=[];let attempt=0;
 const image=await readDownloadImage({load:async()=>++attempt===1?'/cache':'/legacy',read:async path=>{calls.push(`read:${path}`);if(path==='/cache')throw Error('损坏');return Uint8Array.of(2);},removeCache:async path=>{calls.push(`remove:${path}`);return true;}});
 assert.deepEqual(calls,['read:/cache','remove:/cache','read:/legacy']);assert.deepEqual(image,{path:'/legacy',bytes:Uint8Array.of(2)});
});
test('下载文件或取消时不删除文件，也不继续重试',async()=>{
 let loads=0,removes=0;const error=Error('不可读');
 await assert.rejects(readDownloadImage({load:async()=>{loads++;return '/download';},read:async()=>{throw error;},removeCache:async()=>{removes++;return false;}}),error);
 assert.equal(loads,1);assert.equal(removes,1);
 const controller=new AbortController();
 await assert.rejects(readDownloadImage({load:async()=>'/cache',read:async()=>{controller.abort();throw error;},removeCache:async()=>{throw Error('不应删除');},signal:controller.signal}),error);
});
test('重复读取失败保留错误并停止，缺图标记无需读取',async()=>{
 let removes=0;
 await assert.rejects(readDownloadImage({load:async()=>'/cache',read:async()=>{throw Error('不可读');},removeCache:async()=>{removes++;return true;}}),/不可读/);
 assert.equal(removes,1);
 assert.equal(await readDownloadImage({load:async()=> '404',read:async()=>{throw Error('不应读取');},removeCache:async()=>false}),null);
});
test('规范缓存提交失败时清理并从旧下载重新提交',async()=>{
 let loads=0,commits=0;const removed:string[]=[];
 const image=await readDownloadImage({load:async()=>++loads===1?'/cache':'/legacy',read:async path=>Uint8Array.of(path==='/cache'?1:2),commit:async bytes=>{commits++;if(bytes[0]===1)throw Error('提交失败');},removeCache:async path=>{removed.push(path);return path==='/cache';}});
 assert.equal(image?.path,'/legacy');assert.equal(commits,2);assert.deepEqual(removed,['/cache']);
});
test('提交失败同时取消时不清除缓存或再次提交',async()=>{
 const controller=new AbortController();let loads=0;
 await assert.rejects(readDownloadImage({load:async()=>{loads++;return '/cache';},read:async()=>Uint8Array.of(1),commit:async()=>{controller.abort();throw Error('提交失败');},removeCache:async()=>{throw Error('不应删除');},signal:controller.signal}),/提交失败/);
 assert.equal(loads,1);
});
test('缓存失败后旧下载也无法读取时跳过旧文件并回退网络',async()=>{
 const calls:string[]=[];let pass=0;
 const image=await readDownloadImage({load:async skip=>{calls.push(`load:${skip}`);return ++pass===1?'/cache':skip?'/network-cache':'/legacy';},read:async path=>{calls.push(`read:${path}`);if(path!=='/network-cache')throw Error('不可读');return Uint8Array.of(7);},removeCache:async path=>{calls.push(`remove:${path}`);return path==='/cache';},isLegacy:path=>path==='/legacy'});
 assert.equal(image?.path,'/network-cache');assert.deepEqual(calls,['load:false','read:/cache','remove:/cache','load:false','read:/legacy','load:true','read:/network-cache']);
});
test('旧文件迁移失败时跳过旧文件，保留原文件',async()=>{
 const skips:boolean[]=[];let commits=0;
 const image=await readDownloadImage({load:async skip=>{skips.push(skip);return skip?'/cache-new':'/legacy';},read:async()=>Uint8Array.of(1),commit:async()=>{if(++commits===1)throw Error('迁移失败');},removeCache:async()=>false,isLegacy:path=>path==='/legacy'});
 assert.equal(image?.path,'/cache-new');assert.deepEqual(skips,[false,true]);assert.equal(commits,2);
});
test('无法删除规范缓存时使用旧下载，旧文件失败再直接请求网络',async()=>{
 const calls:string[]=[];let legacyGood=true;
 const fallback=()=>recoverDownloadWithoutCache({legacy:async()=>'/old',read:async path=>{calls.push(`read:${path}`);if(!legacyGood)throw Error('损坏');return Uint8Array.of(2);},fetch:async()=>{calls.push('fetch');return Uint8Array.of(3);},commit:async bytes=>{calls.push(`commit:${bytes[0]}`);}});
 const options={load:async()=>'/cache',read:async()=>{throw Error('缓存失败');},removeCache:async()=>{throw Error('不能删除');},isCache:(path:string)=>path==='/cache',fallback};
 assert.equal((await readDownloadImage(options))?.path,'/old');assert.deepEqual(calls,['read:/old','commit:2']);
 calls.length=0;legacyGood=false;assert.deepEqual([...(await readDownloadImage(options))!.bytes],[3]);assert.deepEqual(calls,['read:/old','fetch','commit:3']);
});
test('缓存删除失败恢复期间取消不会发起网络',async()=>{
 const controller=new AbortController();
 await assert.rejects(recoverDownloadWithoutCache({legacy:async()=>'/old',read:async()=>{controller.abort();throw Error('读取失败');},fetch:async()=>{throw Error('不应请求');},commit:async()=>{},signal:controller.signal}),/读取失败/);
});
