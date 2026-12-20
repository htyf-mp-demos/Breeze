import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sendPluginHttpRequest} from '../src/plugin/httpTransport.ts';

test('保留请求及非成功状态的二进制响应', async () => {
  let seen;
  const request = {method: 'POST', url: 'https://example.test/api', headers: {'x-test': 'v'}, body: [0, 128, 255]};
  const result = await sendPluginHttpRequest(request, new AbortController().signal, async (url, options) => {
    seen = {url, options};
    return new Response(new Uint8Array([255, 0, 128]), {status: 404, statusText: 'Not Found', headers: {'x-result': 'ok'}});
  });
  assert.equal(seen.url, request.url);
  assert.deepEqual(Array.from(new Uint8Array(seen.options.body)), request.body);
  assert.equal(seen.options.headers['x-test'], 'v');
  assert.equal(result.status, 404);
  assert.equal(result.headers['x-result'], 'ok');
  assert.deepEqual(result.body, [255, 0, 128]);
});

test('拒绝无效协议及字节，透传取消信号', async () => {
  const controller = new AbortController();
  const base = {method: 'GET', url: 'https://example.test/', headers: {}, body: null};
  await assert.rejects(sendPluginHttpRequest({...base, url: 'file:///secret'}, controller.signal), /HTTP/);
  await assert.rejects(sendPluginHttpRequest({...base, method: 'POST', body: [256]}, controller.signal), /字节/);
  const pending = sendPluginHttpRequest(base, controller.signal, (_, options) => new Promise((_, reject) => {
    options.signal.addEventListener('abort', () => reject(new Error('aborted')));
  }));
  controller.abort();
  await assert.rejects(pending, /aborted/);
});

test('默认网络超时会中止请求，用户取消不会误报超时', async () => {
  const request={method:'GET',url:'https://example.test/',headers:{},body:null};
  const fetchImpl=(_url,options)=>new Promise((_,reject)=>{options.signal.addEventListener('abort',()=>reject(new Error('network aborted')));});
  await assert.rejects(sendPluginHttpRequest(request,new AbortController().signal,fetchImpl,10),error=>error.name==='TimeoutError'&&error.message==='请求超时');
  const controller=new AbortController();const pending=sendPluginHttpRequest(request,controller.signal,fetchImpl,1000);controller.abort();
  await assert.rejects(pending,error=>error.name!=='TimeoutError'&&error.message==='network aborted');
});

test('请求已取消时不会发出网络请求',async()=>{
 const controller=new AbortController();controller.abort();let sent=false;
 const fetchImpl=async(_url,options)=>{sent=true;if(options.signal.aborted)throw new Error('already aborted');return new Response('ok');};
 await assert.rejects(sendPluginHttpRequest({method:'GET',url:'https://example.test',headers:{},body:null},controller.signal,fetchImpl),/已取消/);
 assert.equal(sent,false);
});

test('响应头已到达但响应体卡住也受超时保护',async()=>{
 const request={method:'GET',url:'https://example.test',headers:{},body:null};
 const fetchImpl=async(_url,options)=>({status:200,statusText:'OK',url:'',headers:new Headers(),arrayBuffer:()=>new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('body aborted'))))});
 await assert.rejects(sendPluginHttpRequest(request,new AbortController().signal,fetchImpl,10),error=>error.name==='TimeoutError');
});
