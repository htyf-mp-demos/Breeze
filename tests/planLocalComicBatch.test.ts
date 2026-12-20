import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReadHistoryStore} from '../src/reader/readHistory';
import {FavoriteStore} from '../src/reader/favoriteStore';
import {historyToSync,favoriteToSync} from '../src/sync/comicRecordCodec';
import {snapshotLocalComicRecords,planLocalComicBatch} from '../src/sync/planLocalComicBatch';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';

const base={source:'p',comicId:'c',title:'漫画',description:'简介',cover:{url:'cover'},creator:{name:'作者'},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',deleted:false};
const history={...base,chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,lastReadAt:'2026-01-02T00:00:00Z'};
function setup(){const data=new Map<string,string>();let fail='';return {data,fail:(key:string)=>{fail=key;},raw:{getString:(key:string)=>data.get(key),getAllKeys:()=>[...data.keys()],set:(key:string,value:string)=>{if(key===fail){fail='';throw Error('写入中断');}data.set(key,value);}}};}
test('隔离存储中断后，历史和收藏读取先恢复合并批次',()=>{
  const f=setup(),storage=new RecoverableBatchStorage(f.raw),histories=new ReadHistoryStore(storage),favorites=new FavoriteStore(storage);
  f.raw.set('reader-history:v1:["p","c"]',JSON.stringify(history));f.raw.set('reader-favorite:v1:["p","c"]',JSON.stringify(base));
  const snapshot=snapshotLocalComicRecords(storage),changes=planLocalComicBatch(snapshot,{histories:[historyToSync({...history,pageIndex:7,updatedAt:'2026-01-03T00:00:00Z'})],favorites:[favoriteToSync({...base,deleted:true,updatedAt:'2026-01-04T00:00:00Z'})]});
  f.fail('reader-favorite:v1:["p","c"]');assert.throws(()=>storage.commit(changes),/写入中断/);
  assert.equal(histories.get('p','c')?.pageIndex,7);assert.equal(favorites.get('p','c'),null);
  assert.equal(JSON.parse(f.data.get('reader-favorite:v1:["p","c"]')!).deleted,true);
});
test('快照后本地新增阅读进度时，过期合并批次不能覆盖',()=>{
  const f=setup(),storage=new RecoverableBatchStorage(f.raw);const key='reader-history:v1:["p","c"]';f.raw.set(key,JSON.stringify(history));
  const snapshot=snapshotLocalComicRecords(storage),changes=planLocalComicBatch(snapshot,{histories:[historyToSync({...history,pageIndex:7,updatedAt:'2026-01-03T00:00:00Z'})],favorites:[]});
  f.raw.set(key,JSON.stringify({...history,pageIndex:8,updatedAt:'2026-01-04T00:00:00Z'}));assert.throws(()=>storage.commit(changes),/已变化/);assert.equal(new ReadHistoryStore(storage).get('p','c')?.pageIndex,8);
});
