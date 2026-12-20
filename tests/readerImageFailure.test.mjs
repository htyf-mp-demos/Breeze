import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readerImageFailure} from '../src/reader/readerImageFailure.ts';
import {PluginInvocationError} from '../src/plugin/bundleDispatcher.ts';

test('404 使用错误图，422 和临时错误保留重试', () => {
  assert.equal(readerImageFailure(new Error('HTTP 404')).notFound,true);
  assert.equal(readerImageFailure({statusCode:404}).notFound,true);
  assert.equal(readerImageFailure(new Error('HTTP 422')).notFound,false);
  assert.deepEqual(readerImageFailure(new Error('网络中断')),{notFound:false,message:'网络中断'});
});


test('QuickJS 堆栈不包含错误消息时优先使用原始消息并识别 404',()=>{
  const stack='    at fetchImageBytes (<input>:3:20)';
  assert.deepEqual(readerImageFailure(new PluginInvocationError(stack,null,null,'模拟临时网络错误')),{notFound:false,message:'模拟临时网络错误'});
  assert.deepEqual(readerImageFailure(new PluginInvocationError(stack,null,null,'HTTP 404')),{notFound:true,message:'HTTP 404'});
  assert.deepEqual(readerImageFailure(new PluginInvocationError(stack,422,null,'HTTP 422')),{notFound:false,message:'HTTP 422'});
});
