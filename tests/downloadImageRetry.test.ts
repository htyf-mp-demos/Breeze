import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retryDownloadImage} from '../src/reader/downloadImageRetry';
import {ImageEmptyError,ImageNotFoundError} from '../src/reader/imageLoader';

test('下载图片临时失败后重试，成功后不再重试',async()=>{
 let calls=0,waits=0;const result=await retryDownloadImage(async()=>{if(++calls<3)throw Error('temporary');return '/image';},undefined,{delay:async()=>{waits++;}});
 assert.equal(result,'/image');assert.equal(calls,3);assert.equal(waits,2);
});
test('404、422、空数据不重试，其他错误最多尝试四次',async()=>{
 for(const error of [new ImageNotFoundError(404,0),Object.assign(new Error('missing'),{statusCode:422}),new ImageEmptyError()]){let calls=0;await assert.rejects(retryDownloadImage(async()=>{calls++;throw error;},undefined,{delay:async()=>{}}));assert.equal(calls,1);}
 let calls=0;await assert.rejects(retryDownloadImage(async()=>{calls++;throw Error('temporary');},undefined,{delay:async()=>{}}),/temporary/);assert.equal(calls,4);
});
test('重试间隔取消后不再发起请求',async()=>{
 const abort=new AbortController();let calls=0,finish!:()=>void;const wait=new Promise<void>(resolve=>{finish=resolve;});
 const work=retryDownloadImage(async()=>{calls++;throw Error('temporary');},abort.signal,{delay:()=>wait});
 await Promise.resolve();await Promise.resolve();abort.abort();await assert.rejects(work,/取消/);finish();await Promise.resolve();assert.equal(calls,1);
});
test('等待共享图片时取消，迟到结果不触发后续重试',async()=>{
 const abort=new AbortController();let calls=0,finish!:(value:string)=>void;const shared=new Promise<string>(resolve=>{finish=resolve;});
 const work=retryDownloadImage(()=>{calls++;return shared;},abort.signal);abort.abort();await assert.rejects(work,/取消/);finish('/cache');await Promise.resolve();assert.equal(calls,1);
});
test('持续重试超过四次，关闭后下一次失败停止，404 始终停止',async()=>{
 let enabled=true,calls=0;await assert.rejects(retryDownloadImage(async()=>{calls++;if(calls===6)enabled=false;throw Error('temporary');},undefined,{shouldRetryUntilSuccess:()=>enabled,delay:async()=>{}}),/temporary/);assert.equal(calls,6);
 calls=0;await assert.rejects(retryDownloadImage(async()=>{calls++;throw new ImageNotFoundError(404,0);},undefined,{shouldRetryUntilSuccess:()=>true,delay:async()=>{}}));assert.equal(calls,1);
});
test('不可中断的文件提交在完成后响应取消，不再重试',async()=>{
 const abort=new AbortController();let finish!:()=>void,calls=0;const write=new Promise<void>(resolve=>{finish=resolve;});
 let settled=false;const work=retryDownloadImage(async()=>{calls++;await write;},abort.signal,{interruptInFlight:false,shouldRetryUntilSuccess:()=>true}).finally(()=>{settled=true;});
 abort.abort();await Promise.resolve();assert.equal(settled,false);finish();await assert.rejects(work,/取消/);assert.equal(calls,1);
});
test('章节信息错误可按设置重试，包括 404 状态',async()=>{
 let calls=0;const value=await retryDownloadImage(async()=>{if(++calls<2)throw new ImageNotFoundError(404,0);return 'chapter';},undefined,{retryOn:()=>true,delay:async()=>{}});assert.equal(value,'chapter');assert.equal(calls,2);
});
test('持续重试设置默认开启并可持久化关闭',async()=>{
 const {readRetryDownloadUntilSuccess,saveRetryDownloadUntilSuccess}=await import('../src/reader/downloadSettings');
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 assert.equal(readRetryDownloadUntilSuccess(storage),true);saveRetryDownloadUntilSuccess(storage,false);assert.equal(readRetryDownloadUntilSuccess(storage),false);saveRetryDownloadUntilSuccess(storage,true);assert.equal(readRetryDownloadUntilSuccess(storage),true);
});
