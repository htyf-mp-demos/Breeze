import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ImagePrefetch,nextStreamPrefetchPages} from '../src/reader/imagePrefetch';
import type {ReadSnapshot} from '../src/reader/readSnapshot';
const snapshot=(epId:string,count:number):ReadSnapshot=>({epId,epName:epId,epPages:String(count),length:count,docs:Array.from({length:count},(_,i)=>({id:String(i+1),path:`${i+1}.jpg`,originalName:'',fileServer:'',storageChapterId:'',extern:{}}))});
test('仅预取已进入阅读流且位于当前槽位之后的图片',()=>{
 const a=snapshot('a',3),b=snapshot('b',3),catalog=[{name:'a'},{name:'b'},{name:'c'}];
 const first={chapters:[{index:0,snapshot:a}],currentKey:'0-2'};
 assert.deepEqual(nextStreamPrefetchPages(first,false,false,3,catalog),[]);
 const extended={chapters:[...first.chapters,{index:1,snapshot:b}],currentKey:'0-2'};
 assert.deepEqual(nextStreamPrefetchPages(extended,false,false,3,catalog).map(x=>`${x.chapterId}:${x.page.id}`),['b:1','b:2','b:3']);
 assert.deepEqual(nextStreamPrefetchPages({...extended,currentKey:'transition-1'},true,true,2,catalog).map(x=>`${x.chapterId}:${x.page.id}`),['b:1','b:2']);
 assert.deepEqual(nextStreamPrefetchPages({...extended,currentKey:'missing'},false,false,3,catalog),[]);
});
test('按单双页槽位预取后续图片并衔接下一章节',()=>{
  const a=snapshot('a',4),b=snapshot('b',3);
  const stream={chapters:[{index:0,snapshot:a},{index:1,snapshot:b}],currentKey:'0-1'},catalog=[{name:'a'},{name:'b'}];
  assert.deepEqual(nextStreamPrefetchPages(stream,false,false,3,catalog).map(x=>`${x.chapterId}:${x.page.id}`),['a:3','a:4','b:1']);
  assert.deepEqual(nextStreamPrefetchPages({...stream,currentKey:'0-0'},true,true,3,catalog).map(x=>`${x.chapterId}:${x.page.id}`),['a:2','a:3','a:4']);
  assert.deepEqual(nextStreamPrefetchPages(stream,true,false,3,catalog).map(x=>`${x.chapterId}:${x.page.id}`),['b:1','b:2','b:3']);
  const more={chapters:[{index:0,snapshot:a},{index:1,snapshot:snapshot('b',1)},{index:2,snapshot:snapshot('c',3)}],currentKey:'0-3'};
  assert.deepEqual(nextStreamPrefetchPages(more,false,false,4,[...catalog,{name:'c'}]).map(x=>`${x.chapterId}:${x.page.id}`),['b:1','c:1','c:2','c:3']);
});
test('旧请求缓慢时新位置立即预取，旧队列不再继续',async()=>{
  const page=nextStreamPrefetchPages({chapters:[{index:0,snapshot:snapshot('a',5)}],currentKey:'0-0'},false,false,4,[{name:'a'}]);const started:string[]=[];let release!:()=>void;
  const prefetch=new ImagePrefetch(async item=>{started.push(item.page.id);if(started.length===1)await new Promise<void>(resolve=>{release=resolve;});});
  prefetch.schedule(page);assert.deepEqual(started,['2']);prefetch.schedule([page[0],page[3]]);assert.deepEqual(started,['2','5']);release();
  await new Promise(resolve=>setTimeout(resolve,0));assert.deepEqual(started,['2','5']);
  prefetch.dispose();prefetch.schedule([page[1]]);await new Promise(resolve=>setTimeout(resolve,0));assert.deepEqual(started,['2','5']);
});
test('同一请求并发去重，失败后新位置可重新预取',async()=>{
 const page=nextStreamPrefetchPages({chapters:[{index:0,snapshot:snapshot('a',3)}],currentKey:'0-0'},false,false,1,[{name:'a'}]),started:string[]=[];let fail!:(error:Error)=>void;
 const prefetch=new ImagePrefetch(async item=>{started.push(item.page.id);if(started.length===1)await new Promise<void>((_,reject)=>{fail=reject;});});
 prefetch.schedule(page);prefetch.schedule(page);assert.deepEqual(started,['2']);fail(Error('temporary'));await new Promise(resolve=>setTimeout(resolve,0));
 prefetch.schedule(page);await new Promise(resolve=>setTimeout(resolve,0));assert.deepEqual(started,['2','2']);prefetch.dispose();
});

test('新预取范围取消不再需要的任务，销毁时取消保留的任务',async()=>{
 const pages=nextStreamPrefetchPages({chapters:[{index:0,snapshot:snapshot('a',5)}],currentKey:'0-0'},false,false,3,[{name:'a'}]);const signals=new Map<string,AbortSignal>();
 const prefetch=new ImagePrefetch((item,signal)=>{signals.set(item.page.id,signal);return new Promise(()=>{});});
 prefetch.schedule(pages);assert.equal(signals.get('2')?.aborted,false);prefetch.schedule([pages[0],pages[1]]);assert.equal(signals.get('2')?.aborted,false);assert.equal(signals.get('3')?.aborted,false);
 prefetch.schedule([pages[1]]);assert.equal(signals.get('2')?.aborted,true);assert.equal(signals.get('3')?.aborted,false);prefetch.dispose();assert.equal(signals.get('3')?.aborted,true);
});

test('快速翻页及加入下一章时，预取任务跟随新阅读流并取消旧页',async()=>{
 const a=snapshot('a',3),b=snapshot('b',2),catalog=[{name:'a'},{name:'b'}];
 const pending:Array<{item:string;signal:AbortSignal;finish:()=>void}>=[];
 const prefetch=new ImagePrefetch((item,signal)=>new Promise<void>(finish=>pending.push({item:`${item.chapterId}:${item.page.id}`,signal,finish})));
 const first={chapters:[{index:0,snapshot:a}],currentKey:'0-0'};
 prefetch.schedule(nextStreamPrefetchPages(first,false,false,3,catalog));
 assert.deepEqual(pending.map(x=>x.item),['a:2']);
 const advanced={chapters:[...first.chapters,{index:1,snapshot:b}],currentKey:'0-1'};
 prefetch.schedule(nextStreamPrefetchPages(advanced,false,false,3,catalog));
 assert.equal(pending[0].signal.aborted,true);assert.deepEqual(pending.map(x=>x.item),['a:2','a:3']);
 pending[0].finish();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(pending.length,2);
 pending[1].finish();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(pending[2].item,'b:1');
 prefetch.dispose();assert.equal(pending[2].signal.aborted,true);
});
