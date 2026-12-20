import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReadImageService} from '../src/reader/readImageService';
import {AssetFiles} from '../src/storage/assetFiles';
import {removeCanonicalCache} from '../src/reader/removeCanonicalCache';

test('同一图片迟到的解码失败不会删除已重新下载的缓存',async()=>{
 const files=new Map<string,Uint8Array>(),path='/cache/image';
 const fs={size:async(p:string)=>files.get(p)?.length??null,read:async(p:string)=>files.get(p)!,mkdir:async()=>{},write:async(p:string,b:Uint8Array)=>{files.set(p,Uint8Array.from(b));},move:async(a:string,b:string)=>{files.set(b,files.get(a)!);files.delete(a);},remove:async(p:string)=>{files.delete(p);}};
 const assets=new AssetFiles(fs);files.set(path,Uint8Array.of(1));let requests=0;
 const service=new ReadImageService({pluginId:'source',knownPlain:true,plugin:{call:async()=>false,callImage:async()=>{requests++;return {bytes:Uint8Array.of(2),statusCode:200,responseBodyLength:1};}},store:{find:async()=>files.has(path)?{path}:null,writeCache:async(_identity,bytes)=>{await assets.write(path,bytes);return path;},watchCacheVersion:p=>assets.watchVersion(p),removeCache:async(_identity,p,version)=>removeCanonicalCache(path,p,value=>assets.remove(value,version))}});
 const input={url:'https://example.test/image',path:'image',comicId:'c',chapterId:'1'};
 assert.equal(await service.get(input),path);const lease=service.watchCacheVersion(path)!;
 assert.equal(await service.removeCorruptCache(input,path,lease.version),true);assert.equal(await service.get(input),path);
 assert.equal(await service.removeCorruptCache(input,path,lease.version),true);lease.release();
 assert.deepEqual([...files.get(path)!],[2]);assert.equal(await service.get(input),path);assert.equal(requests,1);
});

test('无缓存下载直接获取并解码，不覆盖损坏缓存',async()=>{
 let writes=0,decoded='';const service=new ReadImageService({pluginId:'source',plugin:{call:async()=>true,callImage:async(_path,args)=>{assert.equal('priority' in (args[0] as {extern:Record<string,unknown>}).extern,false);return {bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1};}},decodeJm:async(_bytes,id)=>{decoded=id;return Uint8Array.of(2);},store:{find:async()=>null,writeCache:async()=>{writes++;return '/cache';}}});
 const bytes=await service.fetchDownloadBytes({url:'https://example.test/a',path:'a',comicId:'c',chapterId:'42',jmDecoded:true});
 assert.deepEqual([...bytes],[2]);assert.equal(decoded,'42');assert.equal(writes,0);
});

test('在线阅读默认优先级与下载原始参数分开，不能共享不同请求',async()=>{
 const payloads:Array<Record<string,unknown>>=[],pending:Array<(value:{bytes:Uint8Array;statusCode:number;responseBodyLength:number})=>void>=[];
 const service=new ReadImageService({pluginId:'source',knownPlain:true,plugin:{call:async()=>false,callImage:async(_path,args)=>{payloads.push((args[0] as {extern:Record<string,unknown>}).extern);return new Promise(resolve=>pending.push(resolve));}},store:{find:async()=>null,writeCache:async()=>'/cache'}});
 const input={url:'https://example.test/image',path:'image',comicId:'c',chapterId:'1'};
 const read=service.get(input),download=service.get({...input,forDownload:true});
 await new Promise(resolve=>setTimeout(resolve,0));assert.equal(payloads.length,2);assert.equal(payloads[0].priority,0);assert.equal('priority' in payloads[1],false);
 for(const finish of pending)finish({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1});
 assert.deepEqual(await Promise.all([read,download]),['/cache','/cache']);
});

test('下载与在线阅读各自使用对应的本地查找顺序',async()=>{
 const service=new ReadImageService({pluginId:'source',knownPlain:true,plugin:{call:async()=>false,callImage:async()=>{throw Error('不应请求');}},store:{find:async()=>({path:'/old'}),findForDownload:async()=>({path:'/cache'}),writeCache:async()=>'/written'}});
 const input={url:'https://example.test/image',path:'image',comicId:'c',chapterId:'e'};
 assert.equal(await service.get(input),'/old');assert.equal(await service.get({...input,forDownload:true}),'/cache');
});

test('占位 URL 在线显示时返回占位符，下载时仍请求并保存图片',async()=>{
 let requests=0;
 const service=new ReadImageService({pluginId:'source',plugin:{call:async()=>false,callImage:async()=>{requests++;return {bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1};}},store:{find:async()=>null,writeCache:async()=>'/cache/image'}});
 const input={url:'https://example.test/nopic-Male.gif',path:'cover.gif',comicId:'c',chapterId:'e'};
 assert.equal(await service.get(input),'nopic-Male.gif');assert.equal(requests,0);
 assert.equal(await service.get({...input,forDownload:true}),'/cache/image');assert.equal(requests,1);
});

test('类型探测失败后缓存回退值，保持同一运行时的章节图片类型一致',async()=>{
 let calls=0,plain=0,jm=0;
 const service=new ReadImageService({pluginId:'source',onPlainDetected:()=>{plain++;},onJmDetected:()=>{jm++;},plugin:{call:async()=>{calls++;if(calls===1)throw Error('临时失败');return true;},callImage:async()=>{throw Error('不应请求');}},store:{find:async()=>null,writeCache:async()=>'/cache'}});
 assert.deepEqual(await Promise.all([service.isJm(),service.isJm()]),[false,false]);
 assert.equal(calls,1);assert.equal(plain,0);
 assert.equal(await service.isJm(),false);assert.equal(await service.isJm(),false);
 assert.equal(calls,1);assert.equal(jm,0);
});

test('首次探测失败后同一章节不会中途切换图片处理类型',async()=>{
 let probes=0,decodes=0;const writes:boolean[]=[];
 const service=new ReadImageService({pluginId:'source',plugin:{call:async()=>{if(++probes===1)throw Error('临时失败');return true;},callImage:async()=>({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1})},decodeJm:async()=>{decodes++;return Uint8Array.of(2);},store:{find:async()=>null,writeCache:async id=>{writes.push(id.jmDecoded===true);return '/cache';}}});
 await service.get({url:'https://example.test/1',path:'1',comicId:'c',chapterId:'e'});
 await service.get({url:'https://example.test/2',path:'2',comicId:'c',chapterId:'e'});
 assert.equal(probes,1);assert.equal(decodes,0);assert.deepEqual(writes,[false,false]);
});

test('下载取消传递到独立图片任务，迟到结果不会写入缓存',async()=>{
 const controller=new AbortController();let release!:(value:{bytes:Uint8Array;statusCode:number;responseBodyLength:number})=>void;let written=0;let captured:unknown;
 const service=new ReadImageService({pluginId:'source',plugin:{call:async()=>false,callImage:async(_path,args,options)=>{captured={args,options};return new Promise(resolve=>{release=resolve;});}},store:{find:async()=>null,writeCache:async()=>{written++;return '/cache';}}});
 const promise=service.get({url:'https://example.test/1',path:'1',comicId:'c',chapterId:'e',signal:controller.signal});
 await new Promise(resolve=>setTimeout(resolve,0));const data=captured as {args:[{taskGroupKey:string;extern:{taskGroupKey:string}}];options:{signal:AbortSignal;taskGroupKey:string}};
 assert.ok(data.args[0].taskGroupKey);assert.equal(data.args[0].extern.taskGroupKey,data.options.taskGroupKey);assert.equal(data.options.signal.aborted,false);
 controller.abort();assert.equal(data.options.signal.aborted,true);release({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1});await assert.rejects(promise,/取消/);assert.equal(written,0);
});

test('优先读取本地文件；缺失时按源参数请求并写入缓存', async () => {
  const calls: any[] = [], writes: any[] = [];
  let exists = true;
  const service = new ReadImageService({pluginId:' (source) ', plugin:{async call(path) {calls.push(path);return false;}, async callImage(path,args) {calls.push([path,args]);return {bytes:Uint8Array.of(1,2),statusCode:200,responseBodyLength:2};}}, store:{async find(identity){calls.push(identity);return exists ? {path:'/download/page'} : null;},async writeCache(identity,bytes){writes.push([identity,[...bytes]]);return '/cache/page';}}});
  const page = {url:'https://img',path:'page.jpg',comicId:'c',chapterId:'1',extern:{priority:3,token:'x'}};
  assert.equal(await service.get(page),'/download/page');
  assert.equal(calls.length,2);
  assert.equal(calls[0],'isJm');
  exists = false;
  assert.equal(await service.get(page),'/cache/page');
  assert.equal(calls[3][0],'fetchImageBytes');const request=calls[3][1][0];assert.equal(request.url,'https://img');assert.equal(request.timeoutMs,30000);assert.equal(request.extern.priority,3);assert.equal(request.extern.token,'x');assert.equal(request.taskGroupKey,request.extern.taskGroupKey);
  assert.deepEqual(writes[0][1],[1,2]);
  assert.equal(writes[0][0].from,'source');
});

test('共享图片仅在最后一个等待者取消时中止，其他等待者仍能收到结果',async()=>{
 const a=new AbortController(),b=new AbortController();let signal:AbortSignal|undefined;let calls=0,release!:(value:any)=>void;
 const service=new ReadImageService({pluginId:'x',plugin:{call:async()=>false,callImage:async(_p,_a,options)=>{calls++;signal=options?.signal;return new Promise(resolve=>{release=resolve;});}},store:{find:async()=>null,writeCache:async()=>'/cache'}});
 const input={url:'https://img',path:'p',comicId:'c',chapterId:'1'};const one=service.get({...input,signal:a.signal}),two=service.get({...input,signal:b.signal});
 await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,1);a.abort();await assert.rejects(one,/取消/);assert.equal(signal?.aborted,false);
 release({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1});assert.equal(await two,'/cache');
 const c=new AbortController(),d=new AbortController();const three=service.get({...input,signal:c.signal}),four=service.get({...input,signal:d.signal});await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,2);c.abort();d.abort();await Promise.all([assert.rejects(three,/取消/),assert.rejects(four,/取消/)]);assert.equal(signal?.aborted,true);release({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1});
});

test('取消后立即重读时，旧请求迟到不会写缓存或移除新请求',async()=>{
 const pending:Array<(value:{bytes:Uint8Array;statusCode:number;responseBodyLength:number})=>void>=[];
 const written:number[]=[];
 const service=new ReadImageService({pluginId:'source',knownPlain:true,plugin:{call:async()=>false,callImage:async()=>new Promise(resolve=>pending.push(resolve))},store:{find:async()=>null,writeCache:async(_identity,bytes)=>{written.push(bytes[0]);return '/cache';}}});
 const input={url:'https://img',path:'p',comicId:'c',chapterId:'1'};
 const controller=new AbortController(),old=service.get({...input,signal:controller.signal});
 await new Promise(resolve=>setTimeout(resolve,0));assert.equal(pending.length,1);
 controller.abort();await assert.rejects(old,/取消/);
 const fresh=service.get(input);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(pending.length,2);
 pending[0]({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1});
 await new Promise(resolve=>setTimeout(resolve,0));assert.deepEqual(written,[]);
 const alsoFresh=service.get(input);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(pending.length,2);
 pending[1]({bytes:Uint8Array.of(2),statusCode:200,responseBodyLength:1});
 assert.deepEqual(await Promise.all([fresh,alsoFresh]),['/cache','/cache']);assert.deepEqual(written,[2]);
});

test('JM 页面必须先解码；封面不解码，错误图片不写缓存', async () => {
  let status: number | null = 200, writes = 0, decoded = 0;
  const plugin = {async call(){return true;}, async callImage(){return {bytes:Uint8Array.of(7),statusCode:status,responseBodyLength:1};}};
  const store = {async find(){return null;},async writeCache(_identity: unknown,bytes: Uint8Array){writes++;return String(bytes[0]);}};
  const input = {url:'https://img',path:'p',comicId:'c',chapterId:'22'};
  const missing = new ReadImageService({pluginId:'x',plugin,store});
  await assert.rejects(missing.get(input),/解码器/);
  assert.equal(writes,0);
  const service = new ReadImageService({pluginId:'x',plugin,store,decodeJm:async(bytes,chapter,url)=>{decoded++;assert.equal(chapter,'22');assert.equal(url,input.url);return Uint8Array.of(bytes[0]+1);}});
  assert.equal(await service.get(input),'8');
  assert.equal(await service.get({...input,isCover:true}),'7');
  assert.equal(decoded,1);
  status = 404;
  await assert.rejects(service.get(input),/HTTP 404/);
  assert.equal(writes,2);
});

test('相同图片的并发请求共享任务，失败后可以重试，离线请求不等待网络', async () => {
  let calls=0,resolveFetch:(value:any)=>void=()=>{},rejectFetch:(error:Error)=>void=()=>{};
  const plugin={call:async()=>false,callImage:async()=>{calls++;return new Promise<any>((resolve,reject)=>{resolveFetch=resolve;rejectFetch=reject;});}};
  const store={find:async()=>null,writeCache:async()=>'/cache/page'};
  const service=new ReadImageService({pluginId:'source',plugin,store});
  const input={url:'https://img',path:'p',comicId:'c',chapterId:'1',extern:{token:'x'}};
  const first=service.get(input),second=service.get(input);
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(calls,1);
  await assert.rejects(service.get({...input,offlineOnly:true}),/本地图片不存在/);
  rejectFetch(Error('network'));
  await Promise.all([assert.rejects(first,/network/),assert.rejects(second,/network/)]);
  const retry=service.get(input);await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(calls,2);resolveFetch({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1});
  assert.equal(await retry,'/cache/page');
});

test('不同鉴权参数的并发图片请求不会错误合并',async()=>{
  let calls=0;const releases:Array<(value:any)=>void>=[];
  const plugin={call:async()=>false,callImage:async()=>{calls++;return new Promise<any>(resolve=>releases.push(resolve));}};
  const service=new ReadImageService({pluginId:'source',plugin,store:{find:async()=>null,writeCache:async()=>'/cache'}});
  const input={url:'https://img',path:'p',comicId:'c',chapterId:'1'};
  const a=service.get({...input,extern:{token:'a'}}),b=service.get({...input,extern:{token:'b'}});
  await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,2);
  releases.forEach(resolve=>resolve({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1}));
  await Promise.all([a,b]);
});

test('损坏缓存清理由存储层校验身份和路径',async()=>{
  const calls:unknown[]=[];
  const service=new ReadImageService({pluginId:'source',plugin:{call:async()=>false,callImage:async()=>({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1})},store:{find:async()=>null,writeCache:async()=>'/cache',removeCache:async(identity,path)=>{calls.push({identity,path});return path==='/cache';}}});
  const input={path:'p',comicId:'c',chapterId:'1'};
  assert.equal(await service.removeCorruptCache(input,'/download'),false);
  assert.equal(await service.removeCorruptCache(input,'/cache'),true);
  assert.deepEqual(calls[1],{identity:{from:'source',...input,storageChapterId:undefined,isCover:false},path:'/cache'});
});

test('JM 解码使用逻辑章节 ID，缓存使用独立存储 ID',async()=>{
  const {pageImageRequest}=await import('../src/reader/pageImageRequest');
  const {createJmDecoder}=await import('../src/reader/jmDecoder');
  const original=Uint8Array.from({length:13},(_,i)=>i);let written:Uint8Array|undefined,identity:any;
  const decoder=createJmDecoder(()=>({height:13,rearrange(strips){const rows=new Uint8Array(13);for(const strip of strips)for(let i=0;i<strip.height;i++)rows[strip.destinationY+i]=original[strip.sourceY+i];return rows;},dispose(){}}),()=> '0'.repeat(32));
  const service=new ReadImageService({pluginId:'bf99008d-010b-4f17-ac7c-61a9b57dc3d9',plugin:{call:async()=>true,callImage:async()=>({bytes:original,statusCode:200,responseBodyLength:13})},store:{find:async()=>null,writeCache:async(id,bytes)=>{identity=id;written=bytes;return '/cache';}},decodeJm:decoder});
  const page={id:'p',path:'p.jpg',originalName:'',fileServer:'https://img/p.jpg',storageChapterId:'md5-storage-hash',extern:{}};
  await service.get(pageImageRequest(page,'comic','220980'));
  assert.equal(identity.chapterId,'220980');assert.equal(identity.storageChapterId,'md5-storage-hash');
  assert.deepEqual([...written!],[9,10,11,12,8,7,6,5,4,3,2,1,0]);
});

test('自定义 JM 图源查找、写入和清理使用同一版本标记，封面不使用',async()=>{
  const seen:any[]=[];let detected=0;
  const service=new ReadImageService({pluginId:'custom',plugin:{call:async()=>true,callImage:async()=>({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1})},onJmDetected:()=>detected++,decodeJm:async()=>Uint8Array.of(2),store:{find:async id=>{seen.push(['find',id]);return null;},writeCache:async(id)=>{seen.push(['write',id]);return '/cache';},removeCache:async(id)=>{seen.push(['remove',id]);return true;}}});
  const page={url:'https://example/p',path:'p',comicId:'c',chapterId:'123'};
  await service.get(page);await service.removeCorruptCache(page,'/cache');await service.get({...page,isCover:true});
  assert.equal(detected,1);assert.deepEqual(seen.map(([action,id])=>[action,id.jmDecoded]),[['find',true],['write',true],['remove',true],['find',undefined],['write',undefined]]);
});

test('已识别 JM 图源查询失败时不会退回旧缓存路径',async()=>{
  let identity:any;
  const service=new ReadImageService({pluginId:'custom',knownJm:true,plugin:{call:async()=>{throw Error('runtime');},callImage:async()=>{throw Error('不应请求图片');}},store:{find:async id=>{identity=id;return {path:'/cache'};},writeCache:async()=>'/cache'}});
  assert.equal(await service.get({url:'',path:'p',comicId:'c',chapterId:'123'}),'/cache');assert.equal(identity.jmDecoded,true);
});

test('取消等待图源类型探测不阻断其他读取，也不会启动已取消图片的网络请求',async()=>{
 let release!:(value:boolean)=>void,calls=0,images=0;
 const service=new ReadImageService({pluginId:'custom',plugin:{call:async()=>{calls++;return new Promise<boolean>(resolve=>{release=resolve;});},callImage:async()=>{images++;return {bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1};}},store:{find:async()=>null,writeCache:async()=>'/cache'}});
 const a=new AbortController(),input={url:'https://img',path:'p',comicId:'c',chapterId:'1'};
 const cancelled=service.get({...input,signal:a.signal}),remaining=service.get({...input,path:'q'});
 await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,1);a.abort();
 await assert.rejects(cancelled,/取消/);assert.equal(images,0);
 release(false);assert.equal(await remaining,'/cache');assert.equal(images,1);
});

test('取消等待本地图片查询后立即结束且迟到查询不会触发网络',async()=>{
 let release!:(value:null)=>void,images=0;
 const service=new ReadImageService({pluginId:'source',plugin:{call:async()=>false,callImage:async()=>{images++;return {bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1};}},store:{find:async()=>new Promise<null>(resolve=>{release=resolve;}),writeCache:async()=>'/cache'}});
 const controller=new AbortController(),pending=service.get({url:'https://img',path:'p',comicId:'c',chapterId:'1',signal:controller.signal});
 await new Promise(resolve=>setTimeout(resolve,0));controller.abort();await assert.rejects(pending,/取消/);
 release(null);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(images,0);
});

test('缓存查询同步触发取消并随后失败时，不泄漏未处理的拒绝',async()=>{
 const controller=new AbortController();let rejectFind!:(error:Error)=>void;
 const service=new ReadImageService({pluginId:'source',plugin:{call:async()=>false,callImage:async()=>{throw Error('不应请求');}},store:{find:()=>{controller.abort();return new Promise((_resolve,reject)=>{rejectFind=reject;});},writeCache:async()=>'/cache'}});
 await assert.rejects(service.get({url:'https://img',path:'p',comicId:'c',chapterId:'1',signal:controller.signal}),/取消/);
 rejectFind(Error('查询失败'));await new Promise(resolve=>setTimeout(resolve,0));
});

test('已识别 JM 图源优先命中正确版本的本地图片，无需等待图源探测',async()=>{
 let calls=0,identity:any;
 const service=new ReadImageService({pluginId:'custom',knownJm:true,plugin:{call:async()=>{calls++;return new Promise(()=>{});},callImage:async()=>{throw Error('不应请求图片');}},store:{find:async id=>{identity=id;return {path:'/decoded'};},writeCache:async()=>'/cache'}});
 assert.equal(await service.get({url:'',path:'p',comicId:'c',chapterId:'1'}),'/decoded');
 assert.equal(identity.jmDecoded,true);assert.equal(calls,0);
});

test('已识别 JM 图源本地缺图时重新探测，并使用实际类型查找与写入',async()=>{
 const identities:any[]=[];let probe=0;
 const service=new ReadImageService({pluginId:'custom',knownJm:true,plugin:{call:async()=>{probe++;return false;},callImage:async()=>({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1})},store:{find:async id=>{identities.push(id);return null;},writeCache:async id=>{identities.push(id);return '/plain';}}});
 assert.equal(await service.get({url:'https://img',path:'p',comicId:'c',chapterId:'1'}),'/plain');
 assert.equal(probe,1);assert.deepEqual(identities.map(id=>id.jmDecoded??false),[true,false,false]);
});

test('已识别 JM 图源缺图且探测失败时按普通图片处理并缓存回退值',async()=>{
 const identities:boolean[]=[];let probes=0,decodes=0,remembered=0;
 const service=new ReadImageService({pluginId:'custom',knownJm:true,onPlainDetected:()=>{remembered++;},plugin:{call:async()=>{probes++;throw Error('探测失败');},callImage:async()=>({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1})},decodeJm:async bytes=>{decodes++;return bytes;},store:{find:async id=>{identities.push(id.jmDecoded===true);return null;},writeCache:async id=>{identities.push(id.jmDecoded===true);return '/plain';}}});
 assert.equal(await service.get({url:'https://img',path:'p',comicId:'c',chapterId:'1'}),'/plain');
 assert.equal(await service.isJm(),false);assert.equal(probes,1);assert.equal(decodes,0);assert.equal(remembered,0);assert.deepEqual(identities,[true,false,false]);
});

test('探测回退后后续图片不再使用过期 JM 缓存标记',async()=>{
 const checked:boolean[]=[];let probes=0;
 const service=new ReadImageService({pluginId:'custom',knownJm:true,plugin:{call:async()=>{probes++;throw Error('探测失败');},callImage:async()=>({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1})},store:{find:async id=>{checked.push(id.jmDecoded===true);return id.path==='second'&&id.jmDecoded?{path:'/stale-jm'}:null;},writeCache:async()=>'/plain'}});
 assert.equal(await service.get({url:'https://img/1',path:'first',comicId:'c',chapterId:'1'}),'/plain');
 assert.equal(await service.get({url:'https://img/2',path:'second',comicId:'c',chapterId:'1'}),'/plain');
 assert.deepEqual(checked,[true,false,false]);assert.equal(probes,1);
});

test('已确认的普通图源优先读取本地，未确认及探测失败不会写入普通类型标记',async()=>{
 let probes=0,remembered=0;
 const service=new ReadImageService({pluginId:'plain',knownPlain:true,onPlainDetected:()=>{remembered++;},plugin:{call:async()=>{probes++;return new Promise(()=>{});},callImage:async()=>{throw Error('不应请求');}},store:{find:async()=>({path:'/plain'}),writeCache:async()=>'/cache'}});
 assert.equal(await service.get({url:'',path:'p',comicId:'c',chapterId:'e'}),'/plain');assert.equal(probes,0);assert.equal(remembered,0);
 const failing=new ReadImageService({pluginId:'other',onPlainDetected:()=>{remembered++;},plugin:{call:async()=>{throw Error('探测失败');},callImage:async()=>{throw Error('不应请求');}},store:{find:async()=>({path:'/local'}),writeCache:async()=>'/cache'}});
 assert.equal(await failing.get({url:'',path:'p',comicId:'c',chapterId:'e'}),'/local');assert.equal(remembered,0);
});

test('普通类型标记按实际插件脚本区分并在成功探测后保存',async()=>{
 const {plainImageIdentity,isKnownPlainImageSource,rememberPlainImageSource}=await import('../src/reader/plainImageIdentity');
 const values=new Map<string,string>(),storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
 const first=plainImageIdentity(' source ','bundle v1'),same=plainImageIdentity('source','bundle v1'),updated=plainImageIdentity('source','bundle v2');
 assert.equal(isKnownPlainImageSource(storage,first),false);rememberPlainImageSource(storage,first);
 assert.equal(isKnownPlainImageSource(storage,same),true);assert.equal(isKnownPlainImageSource(storage,updated),false);
 const service=new ReadImageService({pluginId:'other',onPlainDetected:()=>rememberPlainImageSource(storage,updated),plugin:{call:async()=>false,callImage:async()=>{throw Error('不应请求');}},store:{find:async()=>({path:'/local'}),writeCache:async()=>'/cache'}});
 assert.equal(await service.get({url:'',path:'p',comicId:'c',chapterId:'e'}),'/local');assert.equal(isKnownPlainImageSource(storage,updated),true);
});

test('成功探测新类型会清除同脚本的另一在线类型标记，保留离线标记',async()=>{
 const {plainImageIdentity,jmImageIdentity,isKnownPlainImageSource,rememberImageType}=await import('../src/reader/plainImageIdentity');
 const values=new Map<string,string>([['reader:jm-source:source','true']]),storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
 const plain=plainImageIdentity('source','bundle'),jm=jmImageIdentity('source','bundle');
 rememberImageType(storage,'source','bundle',true);assert.equal(isKnownPlainImageSource(storage,jm),true);assert.equal(isKnownPlainImageSource(storage,plain),false);
 rememberImageType(storage,'source','bundle',false);assert.equal(isKnownPlainImageSource(storage,jm),false);assert.equal(isKnownPlainImageSource(storage,plain),true);assert.equal(values.get('reader:jm-source:source'),'true');
 rememberImageType(storage,'source','bundle',true);assert.equal(isKnownPlainImageSource(storage,jm),true);assert.equal(isKnownPlainImageSource(storage,plain),false);
});

test('旧版本留下相反类型标记时先探测，避免按任一旧标记命中缓存',async()=>{
 const {resolveImageTypeHints}=await import('../src/reader/plainImageIdentity');let probes=0;const checks:boolean[]=[];
 const service=new ReadImageService({pluginId:'source',...resolveImageTypeHints(true,true),plugin:{call:async()=>{probes++;return false;},callImage:async()=>{throw Error('不应请求');}},store:{find:async id=>{checks.push(id.jmDecoded===true);return {path:'/plain'};},writeCache:async()=>'/cache'}});
 assert.equal(await service.get({url:'https://img',path:'p',comicId:'c',chapterId:'1'}),'/plain');assert.equal(probes,1);assert.deepEqual(checks,[false]);
});

test('普通类型标记缓存缺失时重新探测，切换为 JM 后使用解码版本',async()=>{
 const identities:any[]=[];let probed=0,detected=0;
 const service=new ReadImageService({pluginId:'source',knownPlain:true,onJmDetected:()=>{detected++;},plugin:{call:async()=>{probed++;return true;},callImage:async()=>{throw Error('不应请求');}},store:{find:async id=>{identities.push(id);return id.jmDecoded?{path:'/jm'}:null;},writeCache:async()=>'/cache'}});
 assert.equal(await service.get({url:'https://img',path:'p',comicId:'c',chapterId:'1'}),'/jm');
 assert.equal(probed,1);assert.equal(detected,1);assert.deepEqual(identities.map(id=>id.jmDecoded??false),[false,true]);
});

test('自定义 JM 类型标记绑定脚本，更新后先探测再选择本地图片',async()=>{
 const {jmImageIdentity,isKnownPlainImageSource,rememberPlainImageSource}=await import('../src/reader/plainImageIdentity');
 const values=new Map<string,string>(),storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
 const original=jmImageIdentity('source','旧脚本'),updated=jmImageIdentity('source','新脚本');
 rememberPlainImageSource(storage,original);assert.equal(isKnownPlainImageSource(storage,original),true);assert.equal(isKnownPlainImageSource(storage,updated),false);
 let probes=0;const checked:boolean[]=[];
 const service=new ReadImageService({pluginId:'source',knownJm:isKnownPlainImageSource(storage,updated),plugin:{call:async()=>{probes++;return false;},callImage:async()=>{throw Error('不应请求');}},store:{find:async id=>{checked.push(id.jmDecoded===true);return {path:id.jmDecoded?'/旧图片':'/普通图片'};},writeCache:async()=>'/cache'}});
 assert.equal(await service.get({url:'https://img',path:'p',comicId:'c',chapterId:'e'}),'/普通图片');assert.equal(probes,1);assert.deepEqual(checked,[false]);
});
