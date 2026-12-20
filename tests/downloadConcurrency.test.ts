import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveDownloadConcurrency} from '../src/reader/downloadConcurrency';

test('读取图源并发数，非法或失败时回退 5，有效值限制在 1 到 32',async()=>{
 const plugin=(value:unknown)=>({call:async(path:string,args:unknown[])=>{assert.equal(path,'getDownloadConcurrency');assert.deepEqual(args,[{extern:{}}]);return value;}});
 for(const [value,expected] of [[{concurrency:3},3],[{value:' 0 '},1],[{data:{concurrency:100}},32],[{data:{value:'7'}},7],[{value:1.5},5],[{},5]] as const)assert.equal(await resolveDownloadConcurrency(plugin(value)),expected);
 for(const [value,expected] of [['9007199254740992',32],['-9007199254740992',1],['+00000000000000000000032',32],['9223372036854775807',32],['-9223372036854775808',1],['9223372036854775808',5],['-9223372036854775809',5]] as const)assert.equal(await resolveDownloadConcurrency(plugin({value})),expected);
 for(const [value,expected] of [['0x10',16],['+0x20',32],['-0x2',1],['0xffffffffffffffff',1],['0x10000000000000000',5]] as const)assert.equal(await resolveDownloadConcurrency(plugin({value})),expected);
 assert.equal(await resolveDownloadConcurrency({call:async()=>{throw Error('未实现');}}),5);
});
test('取消挂起的图源并发数查询不会被当作默认值',async()=>{
 const controller=new AbortController(),pending=resolveDownloadConcurrency({call:async()=>new Promise(()=>{})},controller.signal);
 controller.abort();await assert.rejects(pending,/取消/);
});
