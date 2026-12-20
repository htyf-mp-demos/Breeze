import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ChapterPrefetch,chapterBoundaryStatus} from '../src/reader/chapterPrefetch';

test('同一章节预取与阅读请求复用，失败和空内容可重试',async()=>{
  const cache=new ChapterPrefetch<string>(2,value=>!!value);let calls=0,resolve!:(value:string)=>void;
  const first=cache.get('a',()=>{calls++;return new Promise<string>(done=>{resolve=done;});});
  const second=cache.get('a',async()=>{calls++;return 'unexpected';});
  await Promise.resolve();assert.equal(calls,1);resolve('chapter');assert.deepEqual(await Promise.all([first,second]),['chapter','chapter']);
  assert.equal(await cache.get('a',async()=>{calls++;return 'unexpected';}),'chapter');
  await assert.rejects(cache.get('b',async()=>{throw Error('offline');}),/offline/);
  assert.equal(await cache.get('b',async()=>''),'');assert.equal(await cache.get('b',async()=>'retry'),'retry');
});

test('切换漫画后旧请求不能覆盖同键的新结果',async()=>{
  const cache=new ChapterPrefetch<string>();let finish!:(value:string)=>void;
  const old=cache.get('same',()=>new Promise<string>(resolve=>{finish=resolve;}));await Promise.resolve();
  cache.clear();const fresh=cache.get('same',async()=>'new');assert.equal(await fresh,'new');
  finish('old');assert.equal(await old,'old');assert.equal(await cache.get('same',async()=>'wrong'),'new');
});

test('容量满时优先淘汰最久未访问章节',async()=>{
  const cache=new ChapterPrefetch<string>(2);let calls=0;
  const get=(key:string)=>cache.get(key,async()=>{calls++;return key;});
  await get('a');await get('b');await get('a');await get('c');await get('b');assert.equal(calls,4);
});

test('状态随请求、成功、失败与重试变化，清空后的旧请求不污染新会话',async()=>{
 const cache=new ChapterPrefetch<string>(2,value=>!!value);const events:string[]=[];const unsubscribe=cache.subscribe(()=>events.push(cache.status('a')));let finish!:(value:string)=>void;
 const pending=cache.get('a',()=>new Promise<string>(resolve=>{finish=resolve;}));assert.equal(cache.status('a'),'loading');await Promise.resolve();finish('data');await pending;assert.equal(cache.status('a'),'ready');assert.deepEqual(events,['loading','ready']);
 await assert.rejects(cache.get('b',async()=>{throw Error('offline');}));assert.equal(cache.status('b'),'error');
 assert.equal(await cache.get('b',async()=>''),'');assert.equal(cache.status('b'),'error');
 assert.equal(await cache.get('b',async()=>'ok'),'ok');assert.equal(cache.status('b'),'ready');
 let oldFinish!:(value:string)=>void;const old=cache.get('c',()=>new Promise<string>(resolve=>{oldFinish=resolve;}));await Promise.resolve();cache.clear();oldFinish('old');await old;assert.equal(cache.status('c'),'hidden');unsubscribe();
});
test('边界显示实际加载状态优先，上一章不套用下一章预取状态',()=>{
 assert.equal(chapterBoundaryStatus('next','加载下一章…','ready'),'loading');
 assert.equal(chapterBoundaryStatus('next','下一章加载失败','ready'),'error');
 assert.equal(chapterBoundaryStatus('next','','ready'),'ready');assert.equal(chapterBoundaryStatus('next','','error'),'error');
 assert.equal(chapterBoundaryStatus('previous','','ready'),'hidden');
});
