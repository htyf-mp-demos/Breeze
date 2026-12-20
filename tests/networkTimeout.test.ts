import {test} from 'node:test';
import assert from 'node:assert/strict';
import {withNetworkTimeout} from '../src/plugin/networkTimeout';

test('请求或响应体卡住时中止并报告超时',async()=>{
 let signal:AbortSignal|undefined;
 await assert.rejects(withNetworkTimeout(async current=>{signal=current;await new Promise(()=>{});return 1;},10),{name:'TimeoutError',message:'请求超时'});
 assert.equal(signal?.aborted,true);
});

test('正常请求与失败传播，不在完成后触发中止',async()=>{
 let signal:AbortSignal|undefined;
 assert.equal(await withNetworkTimeout(async current=>{signal=current;return 42;},10),42);
 await new Promise(resolve=>setTimeout(resolve,20));assert.equal(signal?.aborted,false);
 await assert.rejects(withNetworkTimeout(async()=>{throw Error('断网');},10),/断网/);
});
