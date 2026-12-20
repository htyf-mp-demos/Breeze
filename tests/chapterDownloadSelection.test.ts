import {test} from 'node:test';
import assert from 'node:assert/strict';
import {downloadPermission,selectedDownloadChapters,selectedDownloadedIds} from '../src/reader/chapterDownloadSelection';
import {isChapterDownloadedForStatus} from '../src/reader/offlineLibrary';

test('默认允许下载，图源禁止时保留原因并处理空原因',()=>{
  assert.deepEqual(downloadPermission({}),{allowed:true,reason:''});
  assert.deepEqual(downloadPermission({allowDownload:true}),{allowed:true,reason:''});
  assert.deepEqual(downloadPermission({allowDownload:false,allowDownloadReason:'  版权限制  '}),{allowed:false,reason:'版权限制'});
  assert.deepEqual(downloadPermission({allowDownload:false,allowDownloadReason:''}),{allowed:false,reason:'该图源不允许下载'});
});

test('多选按原章节顺序返回，不修改原列表',()=>{
  const chapters=[{id:'1'},{id:'2'},{id:'3'}];
  assert.deepEqual(selectedDownloadChapters(chapters,new Set(['3','1'])),[chapters[0],chapters[2]]);
  assert.deepEqual(selectedDownloadChapters(chapters,new Set()),[]);
  assert.equal(chapters.length,3);
});


test('多选删除只返回已有下载，映射旧请求 ID 且不会重复删除',()=>{
  const chapter=(id:string,order:number,requestId:string|null=null)=>({id,name:id,order,requestId,groupTitle:'',extern:{}});
  const snapshot={epId:'remote',epName:'一',epPages:'1',length:1,docs:[]};
  const record={source:'s',comicId:'c',title:'漫画',updatedAt:'',chapters:[{chapter:chapter('remote',1),snapshot},{chapter:chapter('three',3),snapshot}]};
  const selected=[chapter('new',1,'remote'),chapter('remote',1),chapter('missing',2)];
  assert.deepEqual(selectedDownloadedIds(record,selected),['remote']);
  assert.deepEqual(selectedDownloadedIds(null,selected),[]);
  assert.deepEqual(record.chapters.map(item=>item.chapter.id),['remote','three']);
});

test('数字章节 ID 与其他已下载章节排序号相同时不会选中删除',()=>{
  const chapter=(id:string,order:number)=>({id,name:id,order,groupTitle:'',extern:{}});
  const snapshot={epId:'saved',epName:'一',epPages:'1',length:1,docs:[]};
  const record={source:'s',comicId:'c',title:'漫画',updatedAt:'',chapters:[{chapter:chapter('saved',2),snapshot}]};
  assert.deepEqual(selectedDownloadedIds(record,[chapter('2',3)]),[]);
});

test('详情状态与删除各自按源端规则匹配',()=>{
  const chapter=(id:string,order:number,requestId:string|null=null)=>({id,name:id,order,requestId,groupTitle:'',extern:{}});
  const snapshot={epId:'saved',epName:'一',epPages:'1',length:1,docs:[]};
  const record={source:'s',comicId:'c',title:'漫画',updatedAt:'',chapters:[{chapter:chapter('saved',2,'remote'),snapshot}]};
  assert.equal(isChapterDownloadedForStatus(record,chapter('new',3,'saved')),true);
  assert.deepEqual(selectedDownloadedIds(record,[chapter('new',3,'saved')]),[]);
  assert.equal(isChapterDownloadedForStatus(record,chapter('remote',3)),false);
  assert.equal(isChapterDownloadedForStatus(record,chapter('saved',3)),true);
  assert.deepEqual(selectedDownloadedIds(record,[chapter('saved',3)]),['saved']);
});

test('多选删除保留未选择章节及其共享文件',async()=>{
  const {OfflineLibrary,removeOfflineChapter}=await import('../src/reader/offlineLibrary');
  const storage=new Map<string,string>(),library=new OfflineLibrary({getString:key=>storage.get(key),set:(key,value)=>{storage.set(key,value);}});
  const chapter=(id:string,order:number)=>({id,name:id,order,groupTitle:'',extern:{}});
  const page=(path:string)=>({id:path,path,originalName:'',fileServer:'',storageChapterId:'',extern:{}});
  const chapters=[chapter('1',1),chapter('2',2),chapter('3',3)];
  for(const item of chapters){const docs=item.id==='2'?[page('shared')]:[page('shared'),page(item.id)];library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter:item,snapshot:{epId:item.id,epName:item.name,epPages:String(docs.length),length:docs.length,docs}});}
  const targets=selectedDownloadedIds(library.get('s','c'),[chapters[0],chapters[2]]),removed:string[]=[];
  for(const chapterId of targets)await removeOfflineChapter({library,source:'s',comicId:'c',chapterId,pathFor:p=>p.path,removeFile:async path=>{removed.push(path);}});
  assert.deepEqual(removed,['1','3']);
  assert.deepEqual(library.get('s','c')?.chapters.map(item=>item.chapter.id),['2']);
});
