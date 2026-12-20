import {test} from 'node:test';
import assert from 'node:assert/strict';
import {OfflineLibrary,downloadOfflineChapter} from '../src/reader/offlineLibrary';
import {ReadHistoryStore} from '../src/reader/readHistory';
import {historyToSync} from '../src/sync/comicRecordCodec';

test('下载时保存的详情可供首次离线阅读生成完整历史，旧下载仍可读取',async()=>{
  const data=new Map<string,string>(),storage={getString:(k:string)=>data.get(k),set:(k:string,v:string)=>{data.set(k,v);}};
  const library=new OfflineLibrary(storage),chapter={id:'ep',name:'第一章',order:1,groupTitle:'',extern:{}};
  const snapshot={epId:'ep',epName:'第一章',length:1,epPages:'1',docs:[{id:'1',path:'1.jpg',originalName:'',fileServer:'x',storageChapterId:'',extern:{}}]};
  const comicMetadata={description:'简介',cover:{url:'封面'},creator:{name:'作者'},titleMeta:[],metadata:[]};
  await downloadOfflineChapter({library,source:'p',comicId:'c',title:'漫画',chapter,snapshot,comicMetadata,savePage:async()=>{}});
  const offline=new OfflineLibrary(storage).get('p','c')!;
  assert.deepEqual(offline.comicMetadata,comicMetadata);
  const history=new ReadHistoryStore(storage).save({source:'p',comicId:'c',title:offline.title,...offline.comicMetadata,chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:2},new Date('2026-01-01T00:00:00Z'));
  assert.equal(historyToSync(history).description,'简介');
  library.saveChapter({source:'p',comicId:'c',title:'漫画',chapter:{...chapter,id:'ep2'},snapshot:{...snapshot,epId:'ep2'}});
  assert.deepEqual(library.get('p','c')!.comicMetadata,comicMetadata);
  const key='reader-download:v1:["p","c"]',old=JSON.parse(data.get(key)!);delete old.comicMetadata;data.set(key,JSON.stringify(old));
  assert.equal(library.get('p','c')!.comicMetadata,undefined);
  const before=library.get('p','c')!;library.updateMetadata('p','c',comicMetadata);
  assert.deepEqual(library.get('p','c')!.comicMetadata,comicMetadata);
  assert.equal(library.get('p','c')!.updatedAt,before.updatedAt);
  assert.deepEqual(library.get('p','c')!.chapters,before.chapters);
  const failingLibrary=new OfflineLibrary({...storage,set:()=>{throw new Error('存储失败');}});
  assert.throws(()=>failingLibrary.updateMetadata('p','c',comicMetadata),/存储失败/);
});
