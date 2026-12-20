import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadPluginImage, ImageNotFoundError, ImageEmptyError, ImageCancelledError} from '../src/reader/imageLoader.ts';
const base = () => ({source:'plugin',url:'https://example.test/image',signal:new AbortController().signal});

test('传递任务组和 extern 并返回原始图片字节', async () => {
  let seen;
  const value = await loadPluginImage({...base(),taskGroupKey:'group',extern:{x:1,taskGroupKey:'old'},fetcher:async args => {seen=args;return {bytes:new Uint8Array([1,255]),statusCode:200,responseBodyLength:2};}});
  assert.deepEqual(Array.from(value),[1,255]);
  assert.deepEqual(seen,{url:'https://example.test/image',timeoutMs:30000,taskGroupKey:'group',extern:{x:1,taskGroupKey:'group'}});
});

test('404、422 和空图片不重试，包括插件抛出的状态', async () => {
  for (const status of [404,422]) {
    let attempts=0;
    await assert.rejects(loadPluginImage({...base(),retry:true,fetcher:async()=>{attempts++;throw Object.assign(new Error('bad'),{statusCode:status});}}),ImageNotFoundError);
    assert.equal(attempts,1);
  }
  await assert.rejects(loadPluginImage({...base(),retry:true,fetcher:async()=>({bytes:new Uint8Array(),statusCode:200,responseBodyLength:0})}),ImageEmptyError);
});

test('可重试错误按次数重试，取消中断等待', async () => {
  let attempts=0;
  const bytes=await loadPluginImage({...base(),retry:true,maxRetries:2,fetcher:async()=>{if (++attempts===1) throw Error('temporary');return {bytes:new Uint8Array([4]),statusCode:null,responseBodyLength:null};}});
  assert.equal(attempts,2);assert.equal(bytes[0],4);
  const controller=new AbortController();
  const pending=loadPluginImage({...base(),signal:controller.signal,retry:true,fetcher:async()=>{throw Error('temporary');}});
  setTimeout(()=>controller.abort(),10);
  await assert.rejects(pending,ImageCancelledError);
});
