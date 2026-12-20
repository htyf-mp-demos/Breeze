import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReadHistoryStore} from '../src/reader/readHistory';
import {OfflineLibrary} from '../src/reader/offlineLibrary';
import {restoreStoredComicMetadata} from '../src/reader/restoreStoredComicMetadata';

test('在线详情补齐旧下载和历史，但不改变进度、时间或其他漫画',()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 const history=new ReadHistoryStore(storage),library=new OfflineLibrary(storage);
 const chapter={id:'one',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p.jpg',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
 library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter,snapshot:{epId:'one',epName:'一',length:1,epPages:'1',docs:[page]}},new Date('2026-01-01T00:00:00Z'));
 const previous=history.save({source:'s',comicId:'c',title:'漫画',chapterId:'one',chapterTitle:'一',chapterOrder:1,pageIndex:3,description:'已有简介'},new Date('2026-01-02T00:00:00Z'));
 const other=history.save({source:'s',comicId:'other',title:'其他',chapterId:'one',chapterTitle:'一',chapterOrder:1,pageIndex:4},new Date('2026-01-02T00:00:00Z'));
 const detail={description:'在线简介',cover:{path:'cover.jpg'},creator:{name:'作者'},titleMeta:[{name:'标题'}],metadata:[{name:'标签'}]};
 restoreStoredComicMetadata(history,library,'s','c',detail);
 const result=history.get('s','c')!;assert.equal(result.description,'已有简介');assert.deepEqual(result.cover,detail.cover);
 assert.equal(result.pageIndex,previous.pageIndex);assert.equal(result.lastReadAt,previous.lastReadAt);assert.equal(result.updatedAt,previous.updatedAt);
 assert.deepEqual(library.get('s','c')?.comicMetadata,detail);assert.deepEqual(history.get('s','other'),other);
});

test('缺少完整详情时不修改记录，已删除历史不被恢复',()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 const history=new ReadHistoryStore(storage),library=new OfflineLibrary(storage),input={source:'s',comicId:'c',title:'漫画',chapterId:'one',chapterTitle:'一',chapterOrder:1,pageIndex:3};
 history.save(input,new Date('2026-01-01T00:00:00Z'));const key='reader-history:v1:["s","c"]',original=data.get(key);
 restoreStoredComicMetadata(history,library,'s','c',{description:'不完整'});assert.equal(data.get(key),original);
 history.remove('s','c',new Date('2026-01-02T00:00:00Z'));
 restoreStoredComicMetadata(history,library,'s','c',{description:'简介',cover:{},creator:{},titleMeta:[],metadata:[]});
 assert.equal(history.get('s','c'),null);assert.equal(JSON.parse(data.get(key)!).deleted,true);
});

test('补齐详情时不将读取过程中的字段兜底写回历史',()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 const history=new ReadHistoryStore(storage),library=new OfflineLibrary(storage),key='reader-history:v1:["s","c"]';
 history.save({source:'s',comicId:'c',title:'漫画',chapterId:'one',chapterTitle:'一',chapterOrder:1,pageIndex:3});
 const original=JSON.parse(data.get(key)!);original.createdAt={invalid:true};original.chapterTitle=null;data.set(key,JSON.stringify(original));
 restoreStoredComicMetadata(history,library,'s','c',{description:'简介',cover:{},creator:{},titleMeta:[],metadata:[]});
 const saved=JSON.parse(data.get(key)!);assert.deepEqual(saved.createdAt,{invalid:true});assert.equal(saved.chapterTitle,null);assert.equal(saved.description,'简介');
});
