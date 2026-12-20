import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DownloadQueue,type DownloadTaskInput} from '../src/reader/downloadQueue';
import {OfflineLibrary,removeOfflineChapter} from '../src/reader/offlineLibrary';
import {deleteDownloadedChapter} from '../src/reader/deleteDownloadedChapter';

const chapter=(id:string):DownloadTaskInput=>({source:'s',comicId:'c',title:'漫画',chapter:{id,name:id,order:1,groupTitle:'',extern:{}}});
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
function fixture(queue:DownloadQueue){
 const values=new Map<string,string>(),library=new OfflineLibrary({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}}),saved=chapter('saved').chapter;
 library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter:saved,snapshot:{epId:'saved',epName:'saved',length:1,epPages:'1',docs:[{id:'p',path:'page',originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}});
 const removed:string[]=[];
 const run=()=>deleteDownloadedChapter({queue,source:'s',comicId:'c',chapterId:'saved',getRecord:()=>library.get('s','c'),remove:()=>removeOfflineChapter({library,source:'s',comicId:'c',chapterId:'saved',pathFor:page=>page.path,coverPath:()=> 'cover',removeFile:async path=>{removed.push(path);}})});
 return {library,removed,run};
}
function memory(){const data=new Map<string,string>();return {getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};}

test('本章存在未完成任务时拒绝删除',async()=>{
 const queue=new DownloadQueue(memory(),async()=>{});queue.enqueue([chapter('saved')]);const f=fixture(queue);
 await assert.rejects(f.run(),/先取消/);assert.ok(f.library.get('s','c'));assert.deepEqual(f.removed,[]);
});

test('同漫画删除期间其他漫画仍可入队',async()=>{
 const queue=new DownloadQueue(memory(),async()=>{});let release=()=>{};const gate=new Promise<void>(resolve=>{release=resolve;});
 const deleting=queue.withComicDeletion('s','c',async()=>{await gate;});
 assert.equal(queue.enqueue([chapter('blocked'),{...chapter('allowed'),comicId:'different'}]),1);
 assert.equal(queue.list()[0].comicId,'different');release();await deleting;
});

test('删除最后一章先等待其他任务取消和清理，期间禁止新任务',async()=>{
 let release=()=>{};const gate=new Promise<void>(resolve=>{release=resolve;}),events:string[]=[];
 const queue=new DownloadQueue(memory(),async(_task,signal)=>{await new Promise<void>(resolve=>signal.addEventListener('abort',()=>resolve(),{once:true}));events.push('aborted');await gate;},async()=>{events.push('cleaned');});
 queue.start();queue.enqueue([chapter('other')]);await tick();const f=fixture(queue),pending=f.run();await tick();
 assert.deepEqual(events,['aborted']);assert.equal(queue.enqueue([chapter('new')]),0);assert.ok(f.library.get('s','c'));assert.deepEqual(f.removed,[]);
 release();await pending;assert.deepEqual(events,['aborted','cleaned']);assert.equal(f.library.get('s','c'),null);assert.deepEqual(f.removed,['page','cover']);assert.equal(queue.enqueue([chapter('new')]),1);
});

test('取消任务的文件清理失败时保留已有章节',async()=>{
 const queue=new DownloadQueue(memory(),async()=>{},async()=>{throw Error('磁盘故障');});queue.enqueue([chapter('other')]);const f=fixture(queue);
 await assert.rejects(f.run(),/磁盘故障/);assert.ok(f.library.get('s','c'));assert.deepEqual(f.removed,[]);
});
