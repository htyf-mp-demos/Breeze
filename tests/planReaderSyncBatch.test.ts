import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReadHistoryStore} from '../src/reader/readHistory';
import {FavoriteStore} from '../src/reader/favoriteStore';
import {readComicPreference,writeComicPreference} from '../src/reader/comicPreference';
import {historyToSync,favoriteToSync} from '../src/sync/comicRecordCodec';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {snapshotReaderSync,planReaderSyncBatch} from '../src/sync/planReaderSyncBatch';
import type {SyncPreview} from '../src/sync/previewComicSync';

const base={source:'p',comicId:'c',title:'漫画',description:'简介',cover:{},creator:{},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',deleted:false};
const history={...base,chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,lastReadAt:'2026-01-02T00:00:00Z'};
const cloud={version:'v1',histories:[historyToSync({...history,pageIndex:7,updatedAt:'2099-01-01T00:00:00Z'})],favorites:[favoriteToSync({...base,deleted:true,updatedAt:'2099-01-01T00:00:00Z'})],readPreferences:[{uniqueKey:'p:c',source:'p',comicId:'c',updatedAt:'2099-01-01T00:00:00Z',deleted:false,overridesJson:'{"readMode":2,"volumeKeyPageTurn":false}'}],follows:[],folders:[],links:[]};
const preview=(raw:Record<string,unknown>):SyncPreview=>({path:'/Breeze_v1/comic_1.bin',histories:[],favorites:[],readPreferences:[],raw});
function setup(){const values=new Map<string,string>();let fail='';const raw={getString:(key:string)=>values.get(key),getAllKeys:()=>[...values.keys()],set:(key:string,value:string)=>{if(key===fail){fail='';throw Error('模拟中断');}values.set(key,value);}};const storage=new RecoverableBatchStorage(raw);raw.set('reader-history:v1:["p","c"]',JSON.stringify(history));raw.set('reader-favorite:v1:["p","c"]',JSON.stringify(base));writeComicPreference(storage,'p','c',{mode:'ltr'});return {values,storage,fail:(key:string)=>{fail=key;}};}
test('三类记录在同一批次恢复后可由现有读取器看到',()=>{
  const f=setup(),snapshot=snapshotReaderSync(f.storage),changes=planReaderSyncBatch(snapshot,preview(cloud));assert.equal(changes.length,3);
  f.fail('reader:comicPreference:v1:["p","c"]');assert.throws(()=>f.storage.commit(changes),/模拟中断/);
  assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,7);assert.equal(new FavoriteStore(f.storage).get('p','c'),null);assert.deepEqual(readComicPreference(f.storage,'p','c'),{mode:'rtl'});
});
test('未支持数据或过期快照均不能产生部分提交',()=>{
  const f=setup(),snapshot=snapshotReaderSync(f.storage);assert.throws(()=>planReaderSyncBatch(snapshot,preview({...cloud,folders:[{syncId:'x'}]})),/folders/);
  const changes=planReaderSyncBatch(snapshot,preview(cloud));writeComicPreference(f.storage,'p','c',{mode:'column'});assert.throws(()=>f.storage.commit(changes),/已变化/);
  assert.equal(new ReadHistoryStore(f.storage).get('p','c')?.pageIndex,3);assert.equal(new FavoriteStore(f.storage).get('p','c')?.deleted,false);
});
