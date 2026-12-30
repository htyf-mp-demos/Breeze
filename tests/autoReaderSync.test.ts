import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AutoReaderSync} from '../src/sync/autoReaderSync';
import {defaultSyncSettings} from '../src/sync/syncSettings';

test('自动同步跳过未配置与关闭状态，并避免重复并发',async()=>{
 const settings=defaultSyncSettings();let calls=0,release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
 const auto=new AutoReaderSync(()=>settings,async()=>{calls++;await gate;},()=>{throw Error('不应失败');});
 await auto.tick();settings.type='webdav';await auto.tick();assert.equal(calls,0);
 settings.webdav={url:'https://example.com',username:'a',password:'b'};settings.autoSync=false;await auto.tick();assert.equal(calls,0);
 settings.autoSync=true;const first=auto.tick();await auto.tick();assert.equal(calls,1);release();await first;await auto.tick();assert.equal(calls,2);
 auto.stop();await auto.tick();assert.equal(calls,2);
});
test('失败后可重试，停止后不再回报迟到错误',async()=>{
 const settings=defaultSyncSettings();settings.type='webdav';settings.webdav={url:'https://example.com',username:'a',password:'b'};
 let fail!: (error:Error)=>void,errors=0;const auto=new AutoReaderSync(()=>settings,()=>new Promise((_,reject)=>{fail=reject;}),()=>errors++);
 const first=auto.tick();fail(Error('网络错误'));await first;assert.equal(errors,1);
 const second=auto.tick();auto.stop();fail(Error('迟到错误'));await second;assert.equal(errors,1);
});
test('读取配置失败会报告错误，不产生未处理的异步异常',async()=>{
 let errors=0;const auto=new AutoReaderSync(()=>{throw Error('存储异常');},async()=>{},()=>errors++);
 await auto.tick();assert.equal(errors,1);
});

test('测试并保存只强制同步一次，不打开定时同步',async()=>{
 const settings=defaultSyncSettings();settings.type='webdav';settings.autoSync=false;
 let count=0;const auto=new AutoReaderSync(()=>settings,async()=>{count++;},error=>{throw error;});
 await auto.tick(true);assert.equal(count,0);
 settings.webdav={url:'https://example.com',username:'a',password:'b'};
 await auto.tick(true);await auto.tick();
 assert.equal(count,1);assert.equal(settings.autoSync,false);
});
