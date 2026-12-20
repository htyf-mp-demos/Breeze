import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectFollowChapters} from '../src/reader/followCheck';
import type {FollowRecord} from '../src/sync/followRecord';
import type {OnlineChapter} from '../src/reader/chapterAdapter';
const follow={source:'p',comicId:'c'} as FollowRecord;
const chapter=(name:string,order:number)=>({id:name,name,order,groupTitle:'',requestId:null,storageId:null,extern:{}} as OnlineChapter);
test('最多重试三次且以最大顺序章节作为最新章节',async()=>{let tries=0,delays=0;const result=await detectFollowChapters({follow,current:()=>true,delay:async ms=>{assert.equal(ms,1000);delays++;},fetch:async()=>{if(++tries<3)throw Error('network');return [chapter('2',2),chapter('1',1),chapter('3',3)];}});assert.deepEqual(result,{count:3,title:'3'});assert.equal(delays,2);});
test('失败返回 null，取消返回 undefined，不继续重试',async()=>{let count=0;assert.equal(await detectFollowChapters({follow,current:()=>true,delay:async()=>{},fetch:async()=>{count++;throw Error();}}),null);assert.equal(count,3);let active=true;count=0;assert.equal(await detectFollowChapters({follow,current:()=>active,delay:async()=>{active=false;},fetch:async()=>{count++;throw Error();}}),undefined);assert.equal(count,1);});

test('取消时立即结束检查并释放迟到的运行时',async()=>{
 const {withFollowRuntime}=await import('../src/reader/followCheck');const controller=new AbortController();let resolveOpen!:(value:{dispose():void})=>void;let disposed=0,worked=0;
 const opening=new Promise<{dispose():void}>(resolve=>{resolveOpen=resolve;});
 const check=withFollowRuntime(controller.signal,()=>opening,async()=>{worked++;return 1;});await Promise.resolve();controller.abort();await assert.rejects(check,/取消/);resolveOpen({dispose:()=>{disposed++;}});await Promise.resolve();await Promise.resolve();assert.equal(disposed,1);assert.equal(worked,0);
});

test('检查运行中取消会释放运行时且不会等待未完成操作',async()=>{
 const {withFollowRuntime}=await import('../src/reader/followCheck');const controller=new AbortController();let disposed=0,start!:()=>void;const started=new Promise<void>(resolve=>{start=resolve;});
 const check=withFollowRuntime(controller.signal,async()=>({dispose:()=>{disposed++;}}),async()=>{start();return new Promise<number>(()=>{});});await started;controller.abort();await assert.rejects(check,/取消/);assert.equal(disposed,1);
});
