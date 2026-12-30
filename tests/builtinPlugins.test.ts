import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash, createHmac, randomBytes, randomUUID, pbkdf2Sync, timingSafeEqual} from 'node:crypto';
import vm from 'node:vm';
import {BIKA_PLUGIN_ID, JM_PLUGIN_ID} from '../src/plugin/builtinPlugins';
import {BUILTIN_BUNDLES} from '../src/plugin/builtinBundles.generated';
// 快照仅作为插件兼容性测试数据，不包含在应用中。
const getBuiltinBundle = (id:string) => {const key=id.replace(/[()]/g,'');return Object.prototype.hasOwnProperty.call(BUILTIN_BUNDLES,key)?BUILTIN_BUNDLES[key]:'';};
import {openPluginRuntime} from '../src/plugin/openPluginRuntime';
import {PluginCache} from '../src/plugin/cacheRoutes';
import type {RuntimeSandbox} from '../src/plugin/pluginRuntime';
import {UnifiedComicPlugin} from '../src/plugin/unifiedComicPlugin';
import {getOnlineComicDetail, searchOnlineComics} from '../src/reader/onlineComic';
import {fetchReadSnapshot} from '../src/reader/readSnapshot';
import {ReadImageService} from '../src/reader/readImageService';
import {loadAdvancedSearch,applyAdvancedSearch} from '../src/plugin/advancedSearch';
import {loadHomeTabs} from '../src/plugin/homeScenes';
import {runFavoriteWorkflow} from '../src/plugin/favoriteWorkflow';

test('内置 bundle 字节摘要与记录一致且未知身份返回空值', () => {
  for (const [id, hash] of [[BIKA_PLUGIN_ID,'4febfb42c479bb5215f3936a842b15484aab615be2157aa5be4934e738639e67'],[JM_PLUGIN_ID,'295d406682a0ec0ec2b32c9a294037bd1576cd61250b31c900dc3e0bda3c53a9']]) {
    assert.equal(createHash('sha256').update(getBuiltinBundle(`(${id})`)).digest('hex'),hash);
  }
  assert.equal(getBuiltinBundle('constructor'),'');
  assert.equal(getBuiltinBundle('other'),'');
});

test('真实内置图源提供高级搜索排序字段并保留数值类型',async()=>{
 const contexts=new Map<string,vm.Context>();const sandbox:RuntimeSandbox={createContext(id){contexts.set(id,vm.createContext({}));return true;},disposeContext(id){contexts.delete(id);},registerHostCallback(id,cb){contexts.get(id)!.__nativeCall=cb;},evalCode(id,code,filename){return vm.runInContext(code,contexts.get(id)!,{filename});},executePendingJobs(){return false;}};
 for(const id of [BIKA_PLUGIN_ID,JM_PLUGIN_ID]){const runtime=await openPluginRuntime({sandbox,pluginId:id,bundle:getBuiltinBundle(id),storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache()});try{const plugin=new UnifiedComicPlugin(id,runtime);const scheme=await loadAdvancedSearch(plugin,{sortBy:2});const field=scheme.fields.find(item=>item.key==='sortBy');assert.ok(field);assert.equal(scheme.values.sortBy,2);assert.equal(applyAdvancedSearch(scheme,scheme.values,{}).sortBy,2);}finally{runtime.dispose();}}
});

test('真实内置图源声明云端收藏列表场景',async()=>{
 const contexts=new Map<string,vm.Context>();const sandbox:RuntimeSandbox={createContext(id){contexts.set(id,vm.createContext({}));return true;},disposeContext(id){contexts.delete(id);},registerHostCallback(id,cb){contexts.get(id)!.__nativeCall=cb;},evalCode(id,code,filename){return vm.runInContext(code,contexts.get(id)!,{filename});},executePendingJobs(){return false;}};
 for(const id of [BIKA_PLUGIN_ID,JM_PLUGIN_ID]){const runtime=await openPluginRuntime({sandbox,pluginId:id,bundle:getBuiltinBundle(id),storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache()});try{const tabs=await loadHomeTabs(new UnifiedComicPlugin(id,runtime),'cloud');assert.equal(tabs.length,1);assert.ok(tabs[0].request?.fnPath);}finally{runtime.dispose();}}
});

test('内置图源快照可在模拟沙箱初始化并读取 getInfo', async () => {
  const contexts = new Map<string, vm.Context>();
  const sandbox: RuntimeSandbox = {
    createContext(id){contexts.set(id,vm.createContext({}));return true;},
    disposeContext(id){contexts.delete(id);},
    registerHostCallback(id,callback){contexts.get(id)!.__nativeCall=callback;},
    evalCode(id,code,filename){return vm.runInContext(code,contexts.get(id)!,{filename});},
    executePendingJobs(){return false;},
  };
  const storage = {getString:(_key:string)=>undefined,set:(_key:string,_value:string)=>{}};
  for (const id of [BIKA_PLUGIN_ID,JM_PLUGIN_ID]) {
    const runtime = await openPluginRuntime({sandbox,pluginId:id,bundle:getBuiltinBundle(id),storage,cache:new PluginCache()});
    try { const info = await runtime.call('getInfo',[{}]); assert.ok(info && typeof info === 'object'); }
    finally { runtime.dispose(); }
  }
  assert.equal(contexts.size,0);
});

test('内置图源通过源 fetch polyfill 与宿主桥返回图片字节', async () => {
  const contexts = new Map<string, vm.Context>();
  const sandbox: RuntimeSandbox = {
    createContext(id){contexts.set(id,vm.createContext({}));return true;}, disposeContext(id){contexts.delete(id);},
    registerHostCallback(id,callback){contexts.get(id)!.__nativeCall=callback;},
    evalCode(id,code,filename){return vm.runInContext(code,contexts.get(id)!,{filename});}, executePendingJobs(){return false;},
  };
  const storage = {getString:(_key:string)=>undefined,set:(_key:string,_value:string)=>{}};
  const urls: string[] = [];
  const fetchImpl: typeof fetch = async (url) => {urls.push(String(url));return new Response(Uint8Array.of(1,128,255),{status:200,headers:{'content-type':'image/jpeg'}});};
  for (const id of [BIKA_PLUGIN_ID,JM_PLUGIN_ID]) {
    const runtime = await openPluginRuntime({sandbox,pluginId:id,bundle:getBuiltinBundle(id),storage,cache:new PluginCache(),fetchImpl});
    try {
      const image=await runtime.callImage('fetchImageBytes',[{url:'https://images.example.test/1.jpg',timeoutMs:30000,extern:{priority:0}}]);
      assert.deepEqual([...image.bytes],[1,128,255]);
    } finally {runtime.dispose();}
  }
  assert.equal(urls.filter(url=>url.startsWith('https://images.example.test/')).length,2);
});

test('Bika 实际图源经桥接完成搜索、详情、章节与图片请求', async () => {
  const contexts = new Map<string, vm.Context>();
  const sandbox: RuntimeSandbox = {
    createContext(id){contexts.set(id,vm.createContext({}));return true;},disposeContext(id){contexts.delete(id);},
    registerHostCallback(id,callback){contexts.get(id)!.__nativeCall=callback;},
    evalCode(id,code,filename){return vm.runInContext(code,contexts.get(id)!,{filename});},executePendingJobs(){return false;},
  };
  const backend = {
    digest(algorithm: string, input: Uint8Array) {const b=createHash(algorithm).update(input).digest();return {hex:b.toString('hex'),base64:b.toString('base64')};},
    hmac(algorithm: string, key: Uint8Array, input: Uint8Array) {const b=createHmac(algorithm,key).update(input).digest();return {hex:b.toString('hex'),base64:b.toString('base64')};},
    randomBytes, randomUUID, pbkdf2(password:Uint8Array,salt:Uint8Array,iterations:number,length:number){const b=pbkdf2Sync(password,salt,iterations,length,'sha256');return {hex:b.toString('hex'),base64:b.toString('base64')};},
    timingSafeEqual:(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&timingSafeEqual(a,b), aes(){throw new Error('unexpected AES');},
  };
  const calls: Array<{url:string; method:string; body:string}> = [];
  const fetchImpl: typeof fetch = async (url, options) => {
    const text=options?.body ? new TextDecoder().decode(options.body as ArrayBuffer) : '';
    calls.push({url:String(url),method:options?.method ?? 'GET',body:text});
    const path=String(url);
    if (path.startsWith('https://image.test/')) return new Response(Uint8Array.of(7,8,9),{status:200});
    let data: unknown={code:200,data:{}};
    if (path.includes('advanced-search')) data={code:200,data:{comics:{page:1,pages:1,total:1,docs:[{_id:'comic-1',title:'测试漫画',thumb:{path:'cover.jpg',fileServer:'https://image.test'}}]}}};
    else if (path.includes('/comic-1/order/1/pages')) data={code:200,data:{ep:{_id:'ep-1',title:'第一话'},pages:{pages:1,docs:[{id:'p1',media:{path:'page.jpg',fileServer:'https://image.test',originalName:'page.jpg'}}]}}};
    else if (path.includes('/comic-1/eps')) data={code:200,data:{eps:{docs:[{_id:'ep-1',title:'第一话',order:1}]}}};
    else if (path.includes('/comic-1/recommendation')) data={code:200,data:{comics:[]}};
    else if (path.includes('/comics/comic-1')) data={code:200,data:{comic:{_id:'comic-1',title:'测试漫画',epsCount:1,thumb:{}}}};
    return new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
  };
  const runtime=await openPluginRuntime({sandbox,pluginId:BIKA_PLUGIN_ID,bundle:getBuiltinBundle(BIKA_PLUGIN_ID),storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),fetchImpl,crypto:backend});
  try {
    const plugin=new UnifiedComicPlugin(BIKA_PLUGIN_ID,runtime);
    const result=await searchOnlineComics(plugin,{keyword:'测试',page:1,isSearchAggregate:false,extern:{}});
    assert.equal(result.items[0]?.id,'comic-1');
    assert.equal(result.items[0]?.title,'测试漫画');
    assert.equal(result.paging.hasReachedMax,true);
    const request=calls.find(call=>call.url.includes('advanced-search'));
    assert.equal(request?.method,'POST');
    assert.equal(JSON.parse(request!.body).keyword,'测试');
    const detail=await getOnlineComicDetail(plugin,'comic-1');
    assert.equal(detail.chapters[0]?.id,'ep-1');
    const snapshot=await fetchReadSnapshot(plugin,{comicId:'comic-1',order:1,chapters:detail.chapters,selectedChapterId:'ep-1',requestId:'',logicalKey:'',storageChapterId:'',chapterExtern:{},hashChapterId:id=>createHash('md5').update(id).digest('hex')});
    assert.equal(snapshot.docs[0]?.path,'page.jpg');
    const image=await runtime.callImage('fetchImageBytes',[{url:snapshot.docs[0].fileServer,timeoutMs:30000}]);
    assert.deepEqual([...image.bytes],[7,8,9]);
    let saved: number[] = [];
    const images=new ReadImageService({pluginId:BIKA_PLUGIN_ID,plugin:runtime,store:{find:async()=>null,writeCache:async(_identity,bytes)=>{saved=[...bytes];return '/cache/page';}}});
    assert.equal(await images.get({url:snapshot.docs[0].fileServer,path:snapshot.docs[0].path,comicId:'comic-1',chapterId:snapshot.epId,extern:snapshot.docs[0].extern}),'/cache/page');
    assert.deepEqual(saved,[7,8,9]);
    const favorite=await runFavoriteWorkflow({plugin,comicId:'comic-1',currentFavorite:false,action:'add',allowLegacy:true,prompt:async()=>null});
    assert.equal(favorite.favorited,true);assert.ok(calls.some(call=>call.url.includes('/comic-1/favourite')&&call.method==='POST'));
  } finally {runtime.dispose();}
});
