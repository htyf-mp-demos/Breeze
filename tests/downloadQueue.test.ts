import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DownloadQueue,cancellableChapters,findChapterDownloadTask,type DownloadTaskInput} from '../src/reader/downloadQueue';
import {PluginInvocationError} from '../src/plugin/bundleDispatcher';
const chapter=(id:string):DownloadTaskInput=>({source:'s',comicId:'c',title:'漫画',chapter:{id,name:id,order:Number(id),groupTitle:'',extern:{}}});
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
function memory(){const data=new Map<string,string>();return {data,getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};}

test('图源下载失败展示原始错误正文并持久化，而非仅展示 QuickJS 栈',async()=>{
 const storage=memory(),queue=new DownloadQueue(storage,async()=>{throw new PluginInvocationError('    at <anonymous> (bundle.js:27)',null,null,'target is not function: getChapter');});
 queue.start();queue.enqueue([chapter('1')]);await tick();
 assert.equal(queue.list()[0].error,'target is not function: getChapter');
 assert.equal(new DownloadQueue(storage,async()=>{}).list()[0].error,'target is not function: getChapter');
});

test('详情任务状态按逻辑 ID 优先、请求 ID 回退并隔离图源漫画',()=>{
 const queue=new DownloadQueue(memory(),async()=>{});
 const task=(id:string)=>({...chapter('1'),chapter:{...chapter('1').chapter,id}});
 queue.enqueue([task('remote'),{...task('logical'),source:'other'},{...task('logical'),comicId:'other'}]);
 const incoming={...task('logical').chapter,requestId:'remote'};
 assert.equal(findChapterDownloadTask(queue.list(),'s','c',incoming)?.chapter.id,'remote');
 queue.enqueue([task('logical')]);
 assert.equal(findChapterDownloadTask(queue.list(),'s','c',incoming)?.chapter.id,'logical');
 assert.equal(findChapterDownloadTask(queue.list(),'missing','c',incoming),undefined);
});

test('顺序执行并去重，取消排队项不会中止正在执行的章节',async()=>{
 const storage=memory(),started:string[]=[],finish:Array<()=>void>=[];
 const queue=new DownloadQueue(storage,task=>new Promise(resolve=>{started.push(task.chapter.id);finish.push(resolve);}));queue.start();
 assert.equal(queue.enqueue([chapter('1'),chapter('2'),chapter('2'),chapter('3')]),3);await tick();assert.deepEqual(started,['1']);
 assert.equal(queue.cancel(chapter('2')),true);finish.shift()!();await tick();assert.deepEqual(started,['1','3']);finish.shift()!();await tick();assert.deepEqual(queue.list(),[]);
});

test('取消清理完成前同一章节不能重新入队，其他章节继续',async()=>{
 const storage=memory(),signals:AbortSignal[]=[],finish:Array<()=>void>=[];
 const queue=new DownloadQueue(storage,(_task,signal)=>new Promise(resolve=>{signals.push(signal);finish.push(resolve);}));queue.start();queue.enqueue([chapter('1'),chapter('2')]);await tick();
 queue.cancel(chapter('1'));assert.equal(signals[0].aborted,true);assert.equal(queue.enqueue([chapter('1')]),0);
 assert.deepEqual(queue.list().map(t=>[t.chapter.id,t.state]),[['1','cancelling'],['2','queued']]);
 finish.shift()!();await tick();assert.equal(signals.length,2);assert.equal(queue.enqueue([chapter('1')]),1);
 finish.shift()!();await tick();assert.equal(signals.length,3);finish.shift()!();await tick();assert.deepEqual(queue.list(),[]);
});

test('失败任务保留等待重试，其余任务继续；重启后恢复未完成任务',async()=>{
 const storage=memory();let failed=false;const queue=new DownloadQueue(storage,async task=>{if(task.chapter.id==='1'&&!failed){failed=true;throw Error('网络故障');}});queue.start();queue.enqueue([chapter('1'),chapter('2')]);await tick();await tick();assert.deepEqual(queue.list().map(t=>[t.chapter.id,t.state]),[['1','failed']]);
 assert.equal(queue.retry(chapter('1')),true);await tick();assert.deepEqual(queue.list(),[]);
 const waiting=new DownloadQueue(storage,async()=>new Promise(()=>{}));waiting.start();waiting.enqueue([chapter('3'),chapter('4')]);await tick();
 const recovered=new DownloadQueue(storage,async()=>new Promise(()=>{}));assert.deepEqual(recovered.list().map(t=>[t.chapter.id,t.state]),[['3','queued'],['4','queued']]);
});

test('取消后等章节清理完成，再启动下一章',async()=>{
 const storage=memory(),events:string[]=[];
 let finishCleanup=()=>{};
 const cleanupGate=new Promise<void>(resolve=>{finishCleanup=resolve;});
 const queue=new DownloadQueue(storage,async(task,signal)=>{
   events.push(`start-${task.chapter.id}`);
   if(task.chapter.id==='1'){
     await new Promise<void>(resolve=>signal.addEventListener('abort',()=>resolve(),{once:true}));
     events.push('cleanup-start');await cleanupGate;events.push('cleanup-end');throw Error('下载已取消');
   }
   events.push('done-2');
 });
 queue.start();queue.enqueue([chapter('1'),chapter('2')]);await tick();
 queue.cancel(chapter('1'));await tick();assert.deepEqual(events,['start-1','cleanup-start']);
 finishCleanup();await tick();assert.deepEqual(events,['start-1','cleanup-start','cleanup-end','start-2','done-2']);
 assert.deepEqual(queue.list(),[]);
});


test('取消状态先持久化，重启后继续清理并保留失败供重试',async()=>{
 const storage=memory(),blocked=new Promise<void>(()=>{}),first=new DownloadQueue(storage,async()=>blocked);
 first.start();first.enqueue([chapter('1')]);await tick();first.cancel(chapter('1'));
 let attempts=0;const recovered=new DownloadQueue(storage,async()=>{throw Error('不可重新下载');},async()=>{attempts++;if(attempts===1)throw Error('清理失败');});
 assert.equal(recovered.list()[0].state,'cancelling');recovered.start();await tick();
 assert.equal(recovered.list()[0].state,'failed');assert.equal(recovered.list()[0].cancelRequested,true);
 assert.equal(recovered.retry(chapter('1')),true);await tick();assert.deepEqual(recovered.list(),[]);assert.equal(attempts,2);
});

test('排队章节取消和清理不等待正在运行的慢任务',async()=>{
 const storage=memory(),events:string[]=[];let finish=()=>{};
 const queue=new DownloadQueue(storage,async task=>{events.push('start-'+task.chapter.id);await new Promise<void>(resolve=>{finish=resolve;});},async task=>{events.push('cleanup-'+task.chapter.id);});
 queue.start();queue.enqueue([chapter('1'),chapter('2')]);await tick();queue.cancel(chapter('2'));await tick();
 assert.deepEqual(events,['start-1','cleanup-2']);assert.deepEqual(queue.list().map(t=>t.chapter.id),['1']);
 finish();await tick();assert.deepEqual(queue.list(),[]);
});

test('并发取消清理失败时保留任务且可在当前下载期间重试',async()=>{
 const storage=memory();let attempts=0,finish=()=>{};
 const queue=new DownloadQueue(storage,async()=>new Promise<void>(resolve=>{finish=resolve;}),async()=>{attempts++;if(attempts===1)throw Error('磁盘故障');});
 queue.start();queue.enqueue([chapter('1'),chapter('2')]);await tick();queue.cancel(chapter('2'));await tick();
 assert.equal(queue.list()[1].state,'failed');assert.equal(queue.retry(chapter('2')),true);await tick();
 assert.equal(attempts,2);assert.deepEqual(queue.list().map(t=>t.chapter.id),['1']);finish();await tick();
});

test('批量取消先落盘再中断，不会启动同批排队章节，保留其他来源',async()=>{
 const storage=memory(),started:string[]=[],cleaned:string[]=[];
 const queue=new DownloadQueue(storage,async(task,signal)=>{
  started.push(task.source+task.chapter.id);
  if(task.source==='s')await new Promise<void>(resolve=>signal.addEventListener('abort',()=>resolve(),{once:true}));
 },async task=>{cleaned.push(task.chapter.id)});
 queue.start();queue.enqueue([chapter('1'),chapter('2'),{...chapter('1'),source:'other'}]);await tick();
 const chosen=queue.list().filter(x=>x.source==='s');
 assert.equal(queue.cancelBatch([...chosen,...chosen]),2);
 assert.equal(queue.cancelBatch(chosen),0);
 assert.deepEqual(queue.list().map(x=>x.state),['cancelling','cancelling','queued']);
 assert.deepEqual(new DownloadQueue(storage,async()=>{}).list().map(x=>x.state),['cancelling','cancelling','queued']);
 await tick();await tick();
 assert.deepEqual(started,['s1','other1']);assert.deepEqual(cleaned.sort(),['1','2']);
 assert.deepEqual(queue.list(),[]);
});
test('确认期间完成并重新加入的同名任务不被旧快照取消',async()=>{
 const queue=new DownloadQueue(memory(),async()=>{});
 queue.enqueue([chapter('1')]);const old=queue.list();queue.start();await tick();
 queue.enqueue([chapter('1')]);assert.equal(queue.cancelBatch(old),0);await tick();
});

test('逐图进度与队列结构变化分开通知，完成仍通知列表刷新',async()=>{
 const events:string[]=[];
 const queue=new DownloadQueue(memory(),async(_task,_signal,progress)=>{
  progress(0,2);progress(1,2);progress(2,2);
 });
 queue.subscribe(event=>events.push(event));
 queue.start();queue.enqueue([chapter('1')]);await tick();
 assert.deepEqual(events.slice(-4),['progress','progress','progress','change']);
 assert.equal(queue.list().length,0);
});

test('章节多选只取消同漫画的排队和下载任务，别名去重并保留原快照',()=>{
 const queue=new DownloadQueue(memory(),async()=>{});
 queue.enqueue([chapter('1'),chapter('2'),chapter('3'),chapter('4'),{...chapter('5'),source:'other'}]);
 const tasks=queue.list();
 tasks[0].state='downloading';tasks[2].state='failed';tasks[3].state='cancelling';
 const selected=[...tasks.map(task=>task.chapter),{...chapter('6').chapter,requestId:'2'}];
 const targets=cancellableChapters(tasks,'s','c',selected);
 assert.equal(targets.length,2);
 assert.equal(targets[0],tasks[0]);assert.equal(targets[1],tasks[1]);
});
