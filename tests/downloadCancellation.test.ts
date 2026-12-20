import {test} from 'node:test';
import assert from 'node:assert/strict';
import {waitForDownload} from '../src/reader/downloadCancellation';

test('取消时立即退出等待，不中断供其他消费者共享的请求',async()=>{
 const controller=new AbortController();let finish!:(value:string)=>void;
 const shared=new Promise<string>(resolve=>{finish=resolve;});const wait=waitForDownload(shared,controller.signal);
 controller.abort();await assert.rejects(wait,/下载已取消/);finish('cached');assert.equal(await shared,'cached');
});
test('正常结果和错误保留，预先取消及迟到失败安全处理',async()=>{
 assert.equal(await waitForDownload(Promise.resolve('ok'),new AbortController().signal),'ok');
 await assert.rejects(waitForDownload(Promise.reject(Error('network')),new AbortController().signal),/network/);
 const controller=new AbortController();controller.abort();await assert.rejects(waitForDownload(Promise.reject(Error('late')),controller.signal),/取消/);
});

test('等待慢图片时取消不会写下载文件或提交章节',async()=>{
 const {downloadOfflineChapter,OfflineLibrary}=await import('../src/reader/offlineLibrary');
 const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);}}),abort=new AbortController();
 const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
 let finish!:(value:string)=>void;const shared=new Promise<string>(resolve=>{finish=resolve;});let writes=0;
 const work=downloadOfflineChapter({library,source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'ep',epName:'一',length:1,epPages:'1',docs:[page]},signal:abort.signal,savePage:async()=>{await waitForDownload(shared,abort.signal);writes++;}});
 abort.abort();await assert.rejects(work,/取消/);finish('done');await Promise.resolve();assert.equal(writes,0);assert.equal(library.get('s','c'),null);
});

test('取消慢离线文件检查后不再扫描或下载，即使检查随后完成',async()=>{
 const {downloadMissingChapters,offlineChapterFilesAvailable,OfflineLibrary}=await import('../src/reader/offlineLibrary');
 const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);}}),abort=new AbortController();
 const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
 const snapshot={epId:'ep',epName:'一',length:2,epPages:'2',docs:[page,{...page,id:'p2',path:'p2'}]};
 library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot,jmDecoded:false});
 let finish!:(value:boolean)=>void;const slow=new Promise<boolean>(resolve=>{finish=resolve;});let scans=0,downloads=0;
 const work=downloadMissingChapters({library,source:'s',comicId:'c',chapters:[chapter],isJm:false,signal:abort.signal,isAvailable:item=>offlineChapterFilesAvailable(item,async()=>{scans++;return slow;},abort.signal),download:async()=>{downloads++;}});
 abort.abort();await assert.rejects(work,/取消/);finish(true);await Promise.resolve();await Promise.resolve();assert.equal(scans,1);assert.equal(downloads,0);
});

test('章节操作完成前取消不再发布已完成进度',async()=>{
 const {downloadMissingChapters,OfflineLibrary}=await import('../src/reader/offlineLibrary');
 const library=new OfflineLibrary({getString:()=>undefined,set:()=>{}}),abort=new AbortController();
 const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}};let progress=0;
 await assert.rejects(downloadMissingChapters({library,source:'s',comicId:'c',chapters:[chapter],signal:abort.signal,download:async()=>{abort.abort();},onProgress:()=>{progress++;}}),/取消/);
 assert.equal(progress,0);
});

test('最后一章的进度回调触发取消仍报告取消',async()=>{
 const {downloadMissingChapters,OfflineLibrary}=await import('../src/reader/offlineLibrary');
 const library=new OfflineLibrary({getString:()=>undefined,set:()=>{}}),abort=new AbortController();
 const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}};
 await assert.rejects(downloadMissingChapters({library,source:'s',comicId:'c',chapters:[chapter],signal:abort.signal,download:async()=>{},onProgress:()=>abort.abort()}),/取消/);
});
