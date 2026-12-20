import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {PluginRuntime,type RuntimeSandbox} from '../src/plugin/pluginRuntime';
import {UnifiedComicPlugin} from '../src/plugin/unifiedComicPlugin';
import {fetchDownloadChapter} from '../src/reader/downloadChapterSnapshot';
import {downloadOfflineChapter,OfflineLibrary} from '../src/reader/offlineLibrary';
import {ReadImageService} from '../src/reader/readImageService';
import {pageImageRequest} from '../src/reader/pageImageRequest';
import {DownloadQueue} from '../src/reader/downloadQueue';
import {AssetFiles} from '../src/storage/assetFiles';
import {readDownloadImage,recoverDownloadWithoutCache} from '../src/reader/readDownloadImage';
import type {AssetCandidate} from '../src/reader/assetPaths';

test('网络图片已取得但缓存不可写时直接提交下载文件，无需再次请求',async()=>{
  let requests=0;let saved:Uint8Array|undefined;
  const service=new ReadImageService({pluginId:'source',knownPlain:true,plugin:{call:async()=>false,callImage:async()=>{requests++;return {bytes:Uint8Array.of(7,8),statusCode:200,responseBodyLength:2};}},store:{find:async()=>null,findForDownload:async()=>null,writeCache:async()=>{throw Error('缓存不可写');}}});
  const request={url:'https://example.test/image',path:'image',comicId:'comic',chapterId:'1'};
  const result=await readDownloadImage({load:skipLegacy=>service.get({...request,forDownload:true,skipLegacy}),read:async()=>{throw Error('不应读取缓存');},removeCache:async()=>{throw Error('不应删除文件');},commit:async bytes=>{saved=bytes;}});
  assert.equal(requests,1);assert.deepEqual([...saved!],[7,8]);assert.deepEqual([...result!.bytes],[7,8]);
  await assert.rejects(service.get(request),/缓存不可写/);
});

test('缓存删除失败且旧下载不可读时，直接解码网络图片并保留两个旧文件',async()=>{
  const files=new Map<string,Uint8Array>([['/cache/image',Uint8Array.of(1)],['/old',Uint8Array.of(2)]]);
  const fs={size:async(path:string)=>files.get(path)?.length??null,read:async(path:string)=>{if(path==='/old'||path==='/cache/image')throw Error('不可读');const bytes=files.get(path);if(!bytes)throw Error('不存在');return bytes;},mkdir:async()=>{},write:async(path:string,bytes:Uint8Array)=>{files.set(path,bytes);},move:async(from:string,to:string)=>{files.set(to,files.get(from)!);files.delete(from);},remove:async(path:string)=>{if(path==='/cache/image')throw Error('不可删除');files.delete(path);}};
  const assets=new AssetFiles(fs),candidates:AssetCandidate[]=[{path:'/download/new',location:'canonicalDownload'},{path:'/old',location:'legacyDownload'}];let requests=0,decoded='';
  const service=new ReadImageService({pluginId:'source',knownJm:true,plugin:{call:async()=>true,callImage:async()=>{requests++;return {bytes:Uint8Array.of(7),statusCode:200,responseBodyLength:1};}},decodeJm:async(_bytes,id)=>{decoded=id;return Uint8Array.of(8);},store:{find:async()=>assets.find(candidates,'/cache/image'),findForDownload:async(_id,skip)=>assets.findForDownload(candidates,'/cache/image',skip),writeCache:async()=>{throw Error('不能覆盖缓存');},removeCache:async(_id,path)=>path==='/cache/image'?assets.remove(path):false}});
  const request={url:'https://example.test/image',path:'image',comicId:'comic',chapterId:'42'},read=(path:string)=>fs.read(path),commit=async(bytes:Uint8Array)=>{await assets.write('/download/new',bytes);};
  const image=await readDownloadImage({load:skipLegacy=>service.get({...request,forDownload:true,skipLegacy}),read,removeCache:path=>service.removeCorruptCache(request,path),isCache:path=>path==='/cache/image',commit,fallback:()=>recoverDownloadWithoutCache({legacy:async()=>'/old',read,fetch:()=>service.fetchDownloadBytes({...request,jmDecoded:true}),commit})});
  assert.equal(requests,1);assert.equal(decoded,'42');assert.deepEqual([...image!.bytes],[8]);assert.deepEqual([...files.get('/download/new')!],[8]);assert.deepEqual([...files.get('/old')!],[2]);assert.deepEqual([...files.get('/cache/image')!],[1]);
});

test('缓存和旧下载都不可读时，下载管线重新请求并保留旧文件',async()=>{
  const files=new Map<string,Uint8Array>([['/cache/image',Uint8Array.of(1)],['/old',Uint8Array.of(2)]]);
  const fs={size:async(path:string)=>files.get(path)?.length??null,read:async(path:string)=>{if(path==='/old'||path==='/cache/image'&&files.get(path)?.[0]===1)throw Error('不可读');const bytes=files.get(path);if(!bytes)throw Error('不存在');return bytes;},mkdir:async()=>{},write:async(path:string,bytes:Uint8Array)=>{files.set(path,bytes);},move:async(from:string,to:string)=>{files.set(to,files.get(from)!);files.delete(from);},remove:async(path:string)=>{files.delete(path);}};
  const assets=new AssetFiles(fs),candidates:AssetCandidate[]=[{path:'/download/new',location:'canonicalDownload'},{path:'/old',location:'legacyDownload'}];let requests=0;
  const service=new ReadImageService({pluginId:'source',knownPlain:true,plugin:{call:async()=>false,callImage:async()=>{requests++;return {bytes:Uint8Array.of(7),statusCode:200,responseBodyLength:1};}},store:{find:async()=>assets.find(candidates,'/cache/image'),findForDownload:async(_id,skip)=>assets.findForDownload(candidates,'/cache/image',skip),writeCache:async(_id,bytes)=>{await assets.write('/cache/image',bytes);return '/cache/image';},removeCache:async(_id,path)=>path==='/cache/image'?assets.remove(path):false}});
  const request={url:'https://example.test/image',path:'image',comicId:'comic',chapterId:'1'};
  const image=await readDownloadImage({load:skipLegacy=>service.get({...request,forDownload:true,skipLegacy}),read:path=>fs.read(path),removeCache:path=>service.removeCorruptCache(request,path),isLegacy:path=>path==='/old',commit:async bytes=>{await assets.write('/download/new',bytes);}});
  assert.equal(requests,1);assert.deepEqual([...files.get('/download/new')!],[7]);assert.deepEqual([...files.get('/old')!],[2]);assert.deepEqual([...image!.bytes],[7]);
});

test('缺少下载接口时，图源桥接到队列的错误保留正文',async()=>{
  const contexts=new Map<string,vm.Context>();
  const sandbox:RuntimeSandbox={createContext:id=>{contexts.set(id,vm.createContext({}));return true;},disposeContext:id=>{contexts.delete(id);},registerHostCallback:(id,callback)=>{contexts.get(id)!.__nativeCall=callback;},evalCode:(id,code,filename)=>vm.runInContext(code,contexts.get(id)!,{filename}),executePendingJobs:()=>false};
  const runtime=new PluginRuntime(sandbox,'missing-chapter',new Map(),[]);runtime.load('module.exports={getReadSnapshot(){return {}}}');
  try{
    const values=new Map<string,string>(),plugin=new UnifiedComicPlugin('missing-chapter',runtime),chapter={id:'1',name:'第一章',order:1,groupTitle:'',extern:{}};
    const queue=new DownloadQueue({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}},async()=>{await fetchDownloadChapter(plugin,{comicId:'comic',chapter,hashChapterId:id=>id});});
    queue.start();queue.enqueue([{source:'missing-chapter',comicId:'comic',title:'测试',chapter}]);
    for(let i=0;i<10&&queue.list()[0]?.state!=='failed';i++)await new Promise(resolve=>setTimeout(resolve,0));
    assert.equal(queue.list()[0]?.state,'failed');assert.match(queue.list()[0].error,/target is not function: getChapter/);
  }finally{runtime.dispose();}
});

test('图源运行时的下载章节可提交到离线库并在无网络时读取',async()=>{
  const contexts=new Map<string,vm.Context>();
  const sandbox:RuntimeSandbox={createContext:id=>{contexts.set(id,vm.createContext({}));return true;},disposeContext:id=>{contexts.delete(id);},registerHostCallback:(id,callback)=>{contexts.get(id)!.__nativeCall=callback;},evalCode:(id,code,filename)=>vm.runInContext(code,contexts.get(id)!,{filename}),executePendingJobs:()=>false};
  const runtime=new PluginRuntime(sandbox,'test',new Map(),[]);
  runtime.load(`module.exports={getReadSnapshot(){throw Error('下载不能使用阅读快照')},getChapter(p){if(p.chapterId!=='remote'||p.extern.chapterId!=='remote'||p.extern.token!=='test')throw Error('下载参数错误');return {data:{chapter:{id:'decoded',pages:[{id:'p',path:'a.jpg',url:'https://example.test/a',extern:{token:'image'}}]}}}}}`);
  try{
    const plugin=new UnifiedComicPlugin('test',runtime),chapter={id:'logical',requestId:'remote',storageId:'local',name:'章节',order:1,groupTitle:'',extern:{token:'test'}};
    const {snapshot,downloadChapterId}=await fetchDownloadChapter(plugin,{comicId:'comic',chapter,hashChapterId:()=>{throw Error('不应计算哈希');}});
    assert.equal(downloadChapterId,'decoded');
    const values=new Map<string,string>(),files=new Map<string,string>();
    const library=new OfflineLibrary({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}});
    await downloadOfflineChapter({library,source:'test',comicId:'comic',title:'漫画',chapter,snapshot,savePage:async page=>{files.set(page.storageChapterId+':'+page.path,'/local/a.jpg');}});
    const stored=library.get('test','comic')!;assert.equal(stored.chapters[0].snapshot.epId,'logical');
    const images=new ReadImageService({pluginId:'test',plugin:{call:async()=>{throw Error('离线不得探测网络');},callImage:async()=>{throw Error('离线不得请求图片');}},store:{find:async id=>{const path=files.get(id.storageChapterId+':'+id.path);return path?{path}:null;},writeCache:async()=>{throw Error('离线不得写缓存');}}});
    const page={...stored.chapters[0].snapshot.docs[0],offlineJmDecoded:false};
    assert.equal(await images.get(pageImageRequest(page,'comic','logical',true)),'/local/a.jpg');
  }finally{runtime.dispose();}
});

test('下载使用图源返回的章节 ID 解码，离线资源仍按存储 ID 查找',async()=>{
  const chapter={id:'logical',requestId:'remote',storageId:'local',name:'章节',order:1,groupTitle:'',extern:{}};
  const {snapshot,downloadChapterId}=await fetchDownloadChapter({call:async()=>({chapter:{id:'decode-123',docs:[{path:'image.jpg',url:'https://example.test/image.jpg'}]}})},{comicId:'comic',chapter,hashChapterId:()=>''});
  let decoded='';const files=new Map<string,string>();
  const service=new ReadImageService({pluginId:'custom',plugin:{call:async()=>true,callImage:async()=>({bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1})},decodeJm:async(_bytes,id)=>{decoded=id;return Uint8Array.of(2);},store:{find:async id=>{const path=files.get(id.storageChapterId+':'+id.path);return path?{path}:null;},writeCache:async id=>{const path='/local/image';files.set(id.storageChapterId+':'+id.path,path);return path;}}});
  const values=new Map<string,string>(),library=new OfflineLibrary({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}});
  await downloadOfflineChapter({library,source:'custom',comicId:'comic',title:'漫画',chapter,snapshot,jmDecoded:true,savePage:async page=>{await service.get(pageImageRequest(page,'comic',downloadChapterId));}});
  assert.equal(decoded,'decode-123');
  const record=library.get('custom','comic')!;assert.equal(record.chapters[0].snapshot.epId,'logical');
  const page={...record.chapters[0].snapshot.docs[0],offlineJmDecoded:true};
  assert.equal(await service.get(pageImageRequest(page,'comic','logical',true)),'/local/image');
});

test('空白章节名称在下载并重新读取后保留图源名称',async()=>{
  const chapter={id:'logical',name:'  ',order:1,groupTitle:'',extern:{}};
  const {snapshot}=await fetchDownloadChapter({call:async()=>({chapter:{name:'图源章节',pages:[{path:'a.jpg',url:'https://example.test/a'}]}})},{comicId:'comic',chapter,hashChapterId:()=>''});
  const values=new Map<string,string>(),library=new OfflineLibrary({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}});
  await downloadOfflineChapter({library,source:'test',comicId:'comic',title:'漫画',chapter,snapshot,savePage:async()=>{}});
  assert.equal(library.get('test','comic')!.chapters[0].chapter.name,'图源章节');
});
