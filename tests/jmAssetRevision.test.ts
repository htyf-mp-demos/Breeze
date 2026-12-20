import {test} from 'node:test';
import assert from 'node:assert/strict';
import {htyfDownloadAssetCandidates} from '../src/reader/htyfAssetPaths';
import {JM_SOURCE_ID} from '../src/reader/imageRevision';
import {ReadImageService} from '../src/reader/readImageService';
test('JM 页面新版本与旧目录隔离，封面及其他图源路径保持原有规则',()=>{
  const base={root:'/tmp/cache',from:JM_SOURCE_ID,path:'p.jpg',comicId:'c',chapterId:'220980',storageChapterId:'hash',isCover:false};
  const page=htyfDownloadAssetCandidates(base)[0].path;
  assert.ok(page.startsWith('/tmp/cache/jm-decoder-v2/'));
  assert.ok(!htyfDownloadAssetCandidates({...base,isCover:true})[0].path.includes('/jm-decoder-v2/'));
  assert.ok(!htyfDownloadAssetCandidates({...base,from:'other'})[0].path.includes('/jm-decoder-v2/'));
  assert.ok(htyfDownloadAssetCandidates({...base,from:'other',jmDecoded:true})[0].path.includes('/jm-decoder-v2/'));
  assert.ok(!htyfDownloadAssetCandidates({...base,from:'other',jmDecoded:true,isCover:true})[0].path.includes('/jm-decoder-v2/'));
});

test('自定义 JM 旧缓存不会被复用，解码后的下载可由离线服务读取',async()=>{
  const files=new Map<string,Uint8Array>();
  const key=(identity:any,root:string)=>htyfDownloadAssetCandidates({...identity,root})[0].path;
  const store={find:async(identity:any)=>{for(const root of ['/download','/cache']){const path=key(identity,root);if(files.has(path))return {path};}return null;},writeCache:async(identity:any,bytes:Uint8Array)=>{const path=key(identity,'/cache');files.set(path,bytes);return path;}};
  const identity={from:'custom',path:'p.jpg',comicId:'c',chapterId:'220980',isCover:false};
  files.set(key(identity,'/cache'),Uint8Array.of(1));let requests=0;
  const online=new ReadImageService({pluginId:'custom',plugin:{call:async()=>true,callImage:async()=>{requests++;return {bytes:Uint8Array.of(2),statusCode:200,responseBodyLength:1};}},store,decodeJm:async()=>Uint8Array.of(3)});
  const input={url:'https://example/p.jpg',path:'p.jpg',comicId:'c',chapterId:'220980'};
  const cache=await online.get(input);assert.equal(requests,1);assert.equal(files.get(cache)?.[0],3);assert.match(cache,/jm-decoder-v2/);
  const download=key({...identity,jmDecoded:true},'/download');files.set(download,files.get(cache)!);
  const offline=new ReadImageService({pluginId:'custom',plugin:{call:async()=>true,callImage:async()=>{throw Error('离线请求网络');}},store});
  assert.equal(await offline.get({...input,offlineOnly:true}),download);
});
