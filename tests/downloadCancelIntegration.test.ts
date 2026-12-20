import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DownloadQueue,type DownloadTaskInput} from '../src/reader/downloadQueue';
import {cleanupHtyfDownloadJournal,downloadHtyfChapter,downloadJournal,offlineLibrary} from '../src/reader/htyfOfflineLibrary';
import type {ReadImageService} from '../src/reader/readImageService';
import {breezeStorage,state} from './fixtures/offline-ports/mock';
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const item=(id:string):DownloadTaskInput=>({source:'test',comicId:'book',title:'测试',chapter:{id,name:id,order:Number(id),groupTitle:'',extern:{}}});

test('慢图片下载前队列已显示已知总页数，取消后可清理',async()=>{
 const task={...item('21'),comicId:'progress-book'};
 const pages=[1,2].map(id=>({id:String(id),path:`page-${id}`,originalName:'',fileServer:'url',storageChapterId:'',extern:{}}));
 let started=()=>{};const entered=new Promise<void>(resolve=>{started=resolve;});
 const images={isJm:async()=>false,get:({signal}:{signal:AbortSignal})=>new Promise<string>((_,reject)=>{started();signal.addEventListener('abort',()=>reject(Error('下载已取消')),{once:true});})} as unknown as ReadImageService;
 const queue=new DownloadQueue(breezeStorage,async(current,signal,progress)=>{await downloadHtyfChapter({source:current.source,comicId:current.comicId,title:current.title,chapter:current.chapter,snapshot:{epId:'21',epName:'21',epPages:'2',length:2,docs:pages},images,downloadRoot:'/download',signal,concurrency:2,onProgress:progress});});
 queue.start();queue.enqueue([task]);await entered;
 assert.deepEqual(queue.list().map(({done,total,state})=>({done,total,state})),[{done:0,total:2,state:'downloading'}]);
 queue.cancel(task);await tick();await tick();assert.deepEqual(queue.list(),[]);
});

test('真实章节写入取消后先清理，再启动队列下一章',async()=>{
 let finishWrite=()=>{},started=()=>{};
 const entered=new Promise<void>(resolve=>{started=resolve;});
 state.events.length=0;state.files.clear();state.writeStarted=started;state.continueWrite=new Promise<void>(resolve=>{finishWrite=resolve;});
 const queue=new DownloadQueue(breezeStorage,async(task,signal)=>{
   state.events.push(`start:${task.chapter.id}`);
   if(task.chapter.id==='2')return;
   const page={id:'1',path:'partial',originalName:'',fileServer:'url',storageChapterId:'',extern:{}};
   const images={isJm:async()=>false,get:async()=>'/cache'} as unknown as ReadImageService;
   await downloadHtyfChapter({source:task.source,comicId:task.comicId,title:task.title,chapter:task.chapter,snapshot:{epId:task.chapter.id,epName:task.chapter.name,epPages:'1',length:1,docs:[page]},images,downloadRoot:'/download',signal});
 });
 queue.start();queue.enqueue([item('1'),item('2')]);await entered;queue.cancel(item('1'));await tick();
 assert.deepEqual(state.events,['start:1','write:/download/f_1/f_2/f_3/f_4']);
 finishWrite();await tick();await tick();
 assert.deepEqual(state.events,['start:1','write:/download/f_1/f_2/f_3/f_4','remove:/download/f_1/f_2/f_3/f_4','start:2']);
 assert.equal(state.files.has('/download/f_1/f_2/f_3/f_4'),false);assert.deepEqual(queue.list(),[]);
});


test('重启后恢复取消检查点，保护已有章节并拒绝跨漫画路径',async()=>{
 state.events.length=0;state.files.clear();
 const chapter=item('3'),id={source:chapter.source,comicId:chapter.comicId,chapterId:chapter.chapter.id};
 const path='/download/f_1/f_2/f_3/f_4';state.files.add(path);downloadJournal.add(id,path);
 const queue=new DownloadQueue(breezeStorage,async()=>{throw Error('不应下载');},task=>cleanupHtyfDownloadJournal({source:task.source,comicId:task.comicId,chapterId:task.chapter.id},'/download'));
 queue.enqueue([chapter]);queue.cancel(chapter);
 const restored=new DownloadQueue(breezeStorage,async()=>{throw Error('不应下载');},task=>cleanupHtyfDownloadJournal({source:task.source,comicId:task.comicId,chapterId:task.chapter.id},'/download'));
 restored.start();await tick();await tick();assert.equal(state.files.has(path),false);assert.deepEqual(downloadJournal.list(id),[]);assert.deepEqual(restored.list(),[]);
 const page={id:'1',path:'partial',originalName:'',fileServer:'url',storageChapterId:'',extern:{}};
 offlineLibrary.saveChapter({source:id.source,comicId:id.comicId,title:'漫画',chapter:chapter.chapter,snapshot:{epId:'3',epName:'3',epPages:'1',length:1,docs:[page]}});
 state.files.add(path);downloadJournal.add(id,path);await cleanupHtyfDownloadJournal(id,'/download');assert.equal(state.files.has(path),true);
 const foreign='/download/f_1/f_99/f_3/f_4';state.files.add(foreign);downloadJournal.add(id,foreign);
 await assert.rejects(cleanupHtyfDownloadJournal(id,'/download'),/路径无效/);assert.equal(state.files.has(foreign),true);downloadJournal.clear(id);
});

test('无文件检查点的排队任务可在其他章节写入期间立即取消',async()=>{
 let finishWrite=()=>{},started=()=>{};
 const entered=new Promise<void>(resolve=>{started=resolve;});state.events.length=0;state.files.clear();state.writeStarted=started;state.continueWrite=new Promise<void>(resolve=>{finishWrite=resolve;});
 const queue=new DownloadQueue(breezeStorage,async(task,signal)=>{
   const page={id:'1',path:'partial',originalName:'',fileServer:'url',storageChapterId:'',extern:{}};
   const images={isJm:async()=>false,get:async()=>'/cache'} as unknown as ReadImageService;
   await downloadHtyfChapter({source:task.source,comicId:task.comicId,title:task.title,chapter:task.chapter,snapshot:{epId:task.chapter.id,epName:task.chapter.name,epPages:'1',length:1,docs:[page]},images,downloadRoot:'/download',signal});
 },task=>cleanupHtyfDownloadJournal({source:task.source,comicId:task.comicId,chapterId:task.chapter.id},'/download'));
 queue.start();queue.enqueue([item('4'),item('5')]);await entered;queue.cancel(item('5'));await tick();
 assert.deepEqual(queue.list().map(task=>task.chapter.id),['4']);
 finishWrite();await tick();await tick();assert.deepEqual(queue.list(),[]);
});

test('不同漫画的已恢复检查点可在慢下载期间清理',async()=>{
 let finishWrite=()=>{},started=()=>{};
 const entered=new Promise<void>(resolve=>{started=resolve;});state.events.length=0;state.files.clear();state.writeStarted=started;state.continueWrite=new Promise<void>(resolve=>{finishWrite=resolve;});
 const running={...item('6'),comicId:'book'},pending={source:'test',comicId:'book2',chapterId:'7'},other='/download/f_1/f_22/f_3/f_4';
 state.files.add(other);downloadJournal.add(pending,other);
 const page={id:'1',path:'partial',originalName:'',fileServer:'url',storageChapterId:'',extern:{}};
 const images={isJm:async()=>false,get:async()=>'/cache'} as unknown as ReadImageService;
 const work=downloadHtyfChapter({source:running.source,comicId:running.comicId,title:running.title,chapter:running.chapter,snapshot:{epId:'6',epName:'6',epPages:'1',length:1,docs:[page]},images,downloadRoot:'/download'});
 await entered;let cleaned=false;const cleanup=cleanupHtyfDownloadJournal(pending,'/download').then(()=>{cleaned=true;});await tick();
 assert.equal(cleaned,true);assert.equal(state.files.has(other),false);finishWrite();await cleanup;await work;
});

test('同一本漫画清理等在途提交完成并保留共享文件',async()=>{
 let finishWrite=()=>{},started=()=>{};
 const entered=new Promise<void>(resolve=>{started=resolve;});state.events.length=0;state.files.clear();state.writeStarted=started;state.continueWrite=new Promise<void>(resolve=>{finishWrite=resolve;});
 const running={...item('8'),comicId:'shared-book'},pending={source:'test',comicId:'shared-book',chapterId:'9'},shared='/download/f_1/f_33/f_3/f_4';
 downloadJournal.add(pending,shared);
 const page={id:'1',path:'partial',originalName:'',fileServer:'url',storageChapterId:'',extern:{}};
 const images={isJm:async()=>false,get:async()=>'/cache'} as unknown as ReadImageService;
 const work=downloadHtyfChapter({source:running.source,comicId:running.comicId,title:running.title,chapter:running.chapter,snapshot:{epId:'8',epName:'8',epPages:'1',length:1,docs:[page]},images,downloadRoot:'/download'});
 await entered;let cleaned=false;const cleanup=cleanupHtyfDownloadJournal(pending,'/download').then(()=>{cleaned=true;});await tick();assert.equal(cleaned,false);
 finishWrite();await work;await cleanup;assert.equal(state.files.has(shared),true);assert.deepEqual(downloadJournal.list(pending),[]);
});

test('章节下载失败后同一本漫画的文件锁仍会释放',async()=>{
 const running={...item('10'),comicId:'book2'},pending={source:'test',comicId:'book2',chapterId:'11'},path='/download/f_1/f_22/f_3/f_4';
 state.files.add(path);downloadJournal.add(pending,path);
 const images={isJm:async()=>false,get:async()=>'/cache'} as unknown as ReadImageService;
 const work=downloadHtyfChapter({source:running.source,comicId:running.comicId,title:running.title,chapter:running.chapter,snapshot:{epId:'10',epName:'10',epPages:'0',length:0,docs:[]},images,downloadRoot:'/download'});
 const cleanup=cleanupHtyfDownloadJournal(pending,'/download');await assert.rejects(work,/章节没有图片/);await cleanup;assert.equal(state.files.has(path),false);
});

test('并发下载取消后等待所有写入并清理检查点',async()=>{
 state.events.length=0;state.files.clear();let release!:()=>void,ready!:()=>void,count=0;
 state.continueWrite=new Promise<void>(resolve=>{release=resolve;});const started=new Promise<void>(resolve=>{ready=resolve;});
 state.writeStarted=()=>{count++;if(count===2)ready();};
 const task={...item('20'),comicId:'concurrent-test'},controller=new AbortController();
 const docs=['a','b'].map(id=>({id,path:id,originalName:'',fileServer:'url',storageChapterId:'',extern:{}}));
 const images={isJm:async()=>false,get:async()=>'/cache'} as unknown as ReadImageService;
 const work=downloadHtyfChapter({source:task.source,comicId:task.comicId,title:task.title,chapter:task.chapter,snapshot:{epId:'20',epName:'20',epPages:'2',length:2,docs},images,downloadRoot:'/download',signal:controller.signal,concurrency:2});
 await started;controller.abort();let settled=false;const outcome=work.then(()=>{settled=true;},()=>{settled=true;});await tick();assert.equal(settled,false);
 release();await outcome;await assert.rejects(work,/取消/);assert.equal(state.files.size,0);assert.equal(offlineLibrary.get(task.source,task.comicId),null);
 await cleanupHtyfDownloadJournal({source:task.source,comicId:task.comicId,chapterId:task.chapter.id},'/download');assert.deepEqual(downloadJournal.list({source:task.source,comicId:task.comicId,chapterId:task.chapter.id}),[]);
});
