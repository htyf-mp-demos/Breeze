import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brotliCompressSync} from 'node:zlib';
import {fetchCloudCatalog,installCloudPlugin,parseCloudCatalog,type CloudPlugin} from '../src/plugin/cloudCatalog';
import {PluginRegistry} from '../src/plugin/pluginRegistry';
const item:CloudPlugin={repo:'author/source',id:'source',name:'源',description:'测试',version:'1.2.3',npmName:'source-pkg',updateUrl:''};
function registry(){const m=new Map<string,string>();return new PluginRegistry({getString:k=>m.get(k),set:(k,v)=>{m.set(k,v);}});}
test('解析源目录并过滤缺少 UUID 的项',()=>{
 assert.deepEqual(parseCloudCatalog([{repo:'author/source',manifest:{uuid:'source',name:'源',version:'1.2.3',describe:'测试',npmName:'source-pkg'}},{manifest:{name:'bad'}}]),[item]);
 assert.throws(()=>parseCloudCatalog({}),/格式错误/);
});
test('目录请求卡住时中止并尝试后续通道',async()=>{
 const signals:AbortSignal[]=[];let count=0;
 const f=async(_input:RequestInfo|URL,init?:RequestInit)=>{count++;if(count===1){signals.push(init!.signal as AbortSignal);return await new Promise<Response>(()=>{});}if(count===2)return Response.json({version:'v1'});return Response.json([{repo:'author/source',manifest:{uuid:'source',name:'源',version:'1.2.3',describe:'测试',npmName:'source-pkg'}}]);};
 assert.deepEqual(await fetchCloudCatalog(f as typeof fetch,10),[item]);assert.equal(signals[0].aborted,true);assert.equal(count,3);
});
test('目录 API 失败后获取版本并顺序回退 CDN',async()=>{
 const calls:string[]=[];const f=async(input:RequestInfo|URL)=>{const url=String(input);calls.push(url);if(url.includes('plugin-list-version'))return Response.json({version:'v42'});if(url.includes('cdn.jsdmirror.cn'))return Response.json([{repo:'author/source',manifest:{uuid:'source',name:'源',version:'1.2.3',describe:'测试',npmName:'source-pkg'}}]);return new Response('',{status:503});};
 assert.deepEqual(await fetchCloudCatalog(f as typeof fetch),[item]);assert.equal(calls.length,4);assert.match(calls[2],/cdn\.jsdmirror\.com.*@v42/);assert.match(calls[3],/cdn\.jsdmirror\.cn/);
});
test('云目录安装使用 Brotli CDN 并在身份不符时保留旧版本',async()=>{
 const store=registry(),script='module.exports={getInfo(){}}',bytes=brotliCompressSync(Buffer.from(script));
 const fetchImpl=(async()=>new Response(bytes)) as typeof fetch;
 const result=await installCloudPlugin({item,registry:store,fetchImpl,inspect:async()=>({uuid:'source',name:'源',version:'1'}),builtinIds:[]});assert.equal(result.version,'1');
 await assert.rejects(installCloudPlugin({item:{...item,npmName:'',updateUrl:'https://example.test/release'},registry:store,fetchImpl:(async(input:RequestInfo|URL)=>String(input).endsWith('.br')?new Response(bytes):Response.json({assets:[{name:'plugin.cjs.br',browser_download_url:'https://example.test/plugin.cjs.br'}]})) as typeof fetch,inspect:async()=>({uuid:'wrong'}),builtinIds:[]}),/ID 不一致/);
 assert.equal(store.get('source')?.version,'1');
});
test('CDN 不可用时选择 release 的压缩资源并验证 ID',async()=>{
 const store=registry(),calls:string[]=[],bytes=brotliCompressSync(Buffer.from('module.exports={}'));
 const f=async(input:RequestInfo|URL)=>{let url=String(input);calls.push(url);if(url==='https://example.test/release')return Response.json({assets:[{name:'a.cjs',browser_download_url:'https://example.test/a.cjs'},{name:'a.cjs.br',browser_download_url:'https://example.test/a.cjs.br'}]});if(url.endsWith('/a.cjs.br'))return new Response(bytes);return new Response('',{status:404});};
 const result=await installCloudPlugin({item:{...item,updateUrl:'https://example.test/release'},registry:store,fetchImpl:f as typeof fetch,inspect:async()=>({uuid:'source'}),builtinIds:[]});
 assert.equal(result.id,'source');assert.equal(calls.length,14);assert.equal(calls.at(-1),'https://example.test/a.cjs.br');
});

test('云目录可更新内置图源，但脚本身份不匹配不能覆盖已保存版本',async()=>{
 const store=registry(),builtin={...item,id:'builtin',npmName:'',updateUrl:'https://example.test/release'};
 const release={assets:[{name:'bundle.cjs',browser_download_url:'https://example.test/bundle.cjs'}]};
 const fetchImpl=(async(input:RequestInfo|URL)=>String(input).endsWith('/release')?Response.json(release):new Response('module.exports={}')) as typeof fetch;
 const installed=await installCloudPlugin({item:builtin,registry:store,fetchImpl,inspect:async()=>({uuid:'builtin',version:'2'}),builtinIds:['builtin']});
 assert.equal(installed.version,'2');
 await assert.rejects(installCloudPlugin({item:builtin,registry:store,fetchImpl,inspect:async()=>({uuid:'other',version:'3'}),builtinIds:['builtin']}),/ID 不一致/);
 assert.equal(store.get('builtin')?.version,'2');
});
