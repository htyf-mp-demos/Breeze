import {test} from 'node:test';
import assert from 'node:assert/strict';
import {installPluginFromUrl,installPluginScript,parsePluginInfo,PluginRegistry} from '../src/plugin/pluginRegistry';
const setup=()=>{const map=new Map<string,string>(),registry=new PluginRegistry({getString:key=>map.get(key),set:(key,value)=>{map.set(key,value);}});return {map,registry};};
test('安装图源前验证身份，之后可停用、启用和删除',async()=>{
  const {registry}=setup(),fetchImpl=async()=>new Response('module.exports={}',{status:200});
  const installed=await installPluginFromUrl({url:'https://example.test/test.cjs',registry,fetchImpl:fetchImpl as typeof fetch,inspect:async()=>({data:{uuid:' (source) ',name:'图源',version:'2'}}),builtinIds:[]});
  assert.equal(installed.id,'source');assert.equal(registry.get('source')?.name,'图源');
  assert.equal(registry.setEnabled('source',false),true);assert.equal(registry.get('source')?.enabled,false);
  assert.equal(registry.setEnabled('source',true),true);assert.equal(registry.remove('source'),true);assert.equal(registry.get('source'),null);
});
test('安装失败不能覆盖已有图源或内置身份',async()=>{
  const {registry}=setup(),fetchImpl=async()=>new Response('script',{status:200}),base={url:'https://example.test/p.js',registry,fetchImpl:fetchImpl as typeof fetch,builtinIds:['builtin']};
  await installPluginFromUrl({...base,inspect:async()=>({uuid:'custom',name:'old'})});
  await assert.rejects(installPluginFromUrl({...base,inspect:async()=>({uuid:'custom',name:'new'})}),/已存在/);
  await assert.rejects(installPluginFromUrl({...base,replace:true,inspect:async()=>{throw Error('broken');}}),/broken/);
  await assert.rejects(installPluginFromUrl({...base,inspect:async()=>({uuid:'builtin'})}),/内置/);
  assert.equal(registry.get('custom')?.name,'old');
  assert.throws(()=>parsePluginInfo({data:{}}),/缺少 uuid/);
  await assert.rejects(installPluginFromUrl({...base,url:'https://example.test/a.br',inspect:async()=>({})}),/解压失败/);
});


test('本地脚本与网络脚本共用校验，取消或失败不会写入注册表',async()=>{
  const {registry}=setup(),inspect=async()=>({uuid:'local',name:'本地图源'}),builtinIds=['builtin'];
  await assert.rejects(installPluginScript({bundle:'<!DOCTYPE html><html>',sourceUrl:'',registry,inspect,builtinIds}),/网页/);
  await assert.rejects(installPluginScript({bundle:' ',sourceUrl:'',registry,inspect,builtinIds}),/为空/);
  assert.deepEqual(registry.list(),[]);
  await installPluginScript({bundle:' module.exports={} ',sourceUrl:'',registry,inspect,builtinIds});
  assert.equal(registry.get('local')?.bundle,'module.exports={}');assert.equal(registry.get('local')?.sourceUrl,'');
});

test('GitHub 图源按源端顺序回退代理及原地址，跳过网页和空响应',async()=>{
 const {registry}=setup(),calls:string[]=[];
 const url='https://raw.githubusercontent.com/owner/repo/main/source.cjs';
 const fetchImpl=async(input:RequestInfo|URL)=>{
  calls.push(String(input));
  if(calls.length===1)throw Error('network');
  if(calls.length===2)return new Response('<!doctype html><html>proxy error</html>');
  if(calls.length===3)return new Response('',{status:200});
  if(calls.length===4)return new Response('down',{status:503});
  return new Response('module.exports={getInfo(){}}');
 };
 const result=await installPluginFromUrl({url,registry,fetchImpl:fetchImpl as typeof fetch,inspect:async()=>({uuid:'fallback'}),builtinIds:[]});
 assert.deepEqual(calls,['https://v4.gh-proxy.org//'+url,'https://gh-proxy.org//'+url,'https://v6.gh-proxy.org//'+url,'https://cdn.gh-proxy.org//'+url,url]);
 assert.equal(result.sourceUrl,url);assert.equal(result.id,'fallback');
});
test('图源下载响应体卡住时中止并尝试下一镜像',async()=>{
 const {registry}=setup();let count=0,signal:AbortSignal|undefined;
 const fetchImpl=async(_input:RequestInfo|URL,init?:RequestInit)=>{count++;if(count===1){signal=init?.signal as AbortSignal;return {ok:true,arrayBuffer:()=>new Promise<ArrayBuffer>(()=>{})} as Response;}return new Response('module.exports={getInfo(){}}');};
 const installed=await installPluginFromUrl({url:'https://github.com/a/b.cjs',registry,fetchImpl:fetchImpl as typeof fetch,inspect:async()=>({uuid:'timeout-fallback'}),builtinIds:[],timeoutMs:10});
 assert.equal(installed.id,'timeout-fallback');assert.equal(count,2);assert.equal(signal?.aborted,true);
});
test('下载成功后图源验证失败不继续尝试其他镜像',async()=>{
 const {registry}=setup(),calls:string[]=[];
 const fetchImpl=async(input:RequestInfo|URL)=>{calls.push(String(input));return new Response('invalid script');};
 await assert.rejects(installPluginFromUrl({url:'https://github.com/a/b',registry,fetchImpl:fetchImpl as typeof fetch,inspect:async()=>{throw Error('invalid bundle');},builtinIds:[]}),/invalid bundle/);
 assert.equal(calls.length,1);assert.deepEqual(registry.list(),[]);
});

test('Brotli 脚本网络安装、本地未知后缀及损坏压缩包',async()=>{
 const {brotliCompressSync}=await import('node:zlib');
 const {decodeLocalPluginScript}=await import('../src/plugin/pluginScriptBytes');
 const script='module.exports={getInfo(){return {uuid:"compressed"}}};';
 const compressed=brotliCompressSync(Buffer.from(script));const {registry}=setup();
 const result=await installPluginFromUrl({url:'https://example.test/source.cjs.br?version=1',registry,fetchImpl:(async()=>new Response(compressed)) as typeof fetch,inspect:async bundle=>{assert.equal(bundle,script);return {uuid:'compressed'};},builtinIds:[]});
 assert.equal(result.bundle,script);
 assert.equal(decodeLocalPluginScript(compressed,'document.bin'),script);
 assert.equal(decodeLocalPluginScript(Buffer.from(script),'document.bin'),script);
 assert.throws(()=>decodeLocalPluginScript(Buffer.from('not brotli'),'x.br'),/解压失败/);
 assert.throws(()=>decodeLocalPluginScript(Buffer.from('plain text'),'x.txt'),/不支持/);
});

test('压缩包解压输出不得超过脚本上限',async()=>{
 const {brotliCompressSync}=await import('node:zlib');
 const {decodePluginScriptBytes}=await import('../src/plugin/pluginScriptBytes');
 const compressed=brotliCompressSync(Buffer.alloc(8*1024*1024+1,65));
 assert.throws(()=>decodePluginScriptBytes(compressed,true),/解压失败/);
});
