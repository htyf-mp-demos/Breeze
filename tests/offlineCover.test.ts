import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareOfflineCover} from '../src/reader/offlineCover';
import {OfflineLibrary} from '../src/reader/offlineLibrary';

const metadata={description:'简介',cover:{url:'https://example.test/cover',path:'',extern:{path:'cover.jpg',token:'x'}},creator:{},titleMeta:[],metadata:[]};
test('首次下载使用封面 extern 路径并保留其他漫画元数据',async()=>{
 let input:unknown;
 const result=await prepareOfflineCover(metadata,async value=>{input=value;});
 assert.deepEqual(input,{url:'https://example.test/cover',path:'cover.jpg'});assert.equal(result?.cover.path,'cover.jpg');assert.equal(result?.description,'简介');assert.equal(metadata.cover.path,'');
});
test('封面不可用时清空离线引用，但取消会中断任务',async()=>{
 const result=await prepareOfflineCover(metadata,async()=>{throw Error('404');});
 assert.equal(result?.cover.url,'');assert.equal(result?.cover.path,'');assert.deepEqual(result?.cover.extern,{path:'',token:'x'});
 const controller=new AbortController();await assert.rejects(prepareOfflineCover(metadata,async()=>{controller.abort();throw Error('已取消');},controller.signal),/取消/);
});
test('缺少路径或 URL 时不请求封面',async()=>{
 let calls=0;const result=await prepareOfflineCover({...metadata,cover:{url:'',path:'cover'}},async()=>{calls++;});
 assert.equal(calls,0);assert.equal(result?.cover.path,'');
});
test('准备的本地封面引用可随下载记录保存和重新读取',async()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}},library=new OfflineLibrary(storage);
 const prepared=await prepareOfflineCover(metadata,async()=>{}),chapter={id:'ep',name:'章节',order:1,groupTitle:'',extern:{}};
 library.saveChapter({source:'source',comicId:'comic',title:'漫画',chapter,comicMetadata:prepared,snapshot:{epId:'ep',epName:'章节',length:1,epPages:'1',docs:[{id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}});
 assert.equal(new OfflineLibrary(storage).get('source','comic')?.comicMetadata?.cover.path,'cover.jpg');
});
