import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DownloadJournal} from '../src/reader/downloadJournal';
const identity={source:'s',comicId:'c',chapterId:'1'};
test('下载检查点跨实例恢复，重复写入不会覆盖其他章节',()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 const journal=new DownloadJournal(storage),other={...identity,chapterId:'2'};
 assert.equal(journal.add(identity,'/a'),true);assert.equal(journal.add(identity,'/a'),false);journal.add(other,'/b');
 const restored=new DownloadJournal(storage);assert.deepEqual(restored.list(identity),['/a']);restored.clear(identity);assert.deepEqual(restored.list(other),['/b']);
});
test('损坏的检查点拒绝清理，避免把损坏数据当成空列表',()=>{
 const journal=new DownloadJournal({getString:()=>'{',set:()=>{}});assert.throws(()=>journal.list(identity),/损坏/);
});
