import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FollowStore,unreadFollowCount} from '../src/reader/followStore';
import {parseFollowRecord} from '../src/sync/followRecord';
const input={source:' plugin ',comicId:' book ',title:'漫画',description:'',cover:{url:'x'},creator:{},titleMeta:[],metadata:[],chapterCount:2,latestTitle:'第二章'};
const storage=()=>{const data=new Map<string,string>();return {data,getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};};
const at=(day:number)=>new Date(`2026-01-${String(day).padStart(2,'0')}T00:00:00Z`);

test('追更新增、检测、在线确认、软删除与恢复保留源同步格式',()=>{
 const s=storage(),store=new FollowStore(s),first=store.add(input,at(1));assert.equal(first.uniqueKey,'plugin:book');assert.equal(parseFollowRecord(first).cover,'{"url":"x"}');
 assert.equal(store.recordCheck('plugin','book',{count:4,title:'第四章'},null,at(2)),true);assert.equal(unreadFollowCount(store.get('plugin','book')!,null),2);
 assert.equal(store.confirmOnline('plugin','book',1,'旧',at(3)),false);assert.equal(store.confirmOnline('plugin','book',4,'第四章',at(3)),true);assert.equal(unreadFollowCount(store.get('plugin','book')!,null),0);
 assert.equal(store.remove('plugin','book',at(4)),true);assert.equal(store.get('plugin','book'),null);const restored=store.add(input,at(5));assert.equal(restored.createdAt,first.createdAt);assert.equal(restored.deleted,false);
});

test('失败状态仅内存保存，失败不改变已检测结果，损坏数据不会被覆盖',()=>{
 const s=storage(),store=new FollowStore(s);store.add(input,at(1));store.recordCheck('plugin','book',{count:4,title:'四'},null,at(2));store.recordCheck('plugin','book',null,null,at(3));assert.equal(store.lastCheckFailed('plugin','book'),true);assert.equal(new FollowStore(s).lastCheckFailed('plugin','book'),false);assert.equal(store.get('plugin','book')?.detectedChapterCount,4);
 s.data.set('reader:sync:follows:v1','{');assert.throws(()=>store.add(input,at(4)),/损坏/);assert.equal(s.data.get('reader:sync:follows:v1'),'{');
});

test('批量已读只更新未读追更并对齐检测章节',()=>{
 const s=storage(),store=new FollowStore(s);store.add(input,at(1));store.recordCheck('plugin','book',{count:4,title:'第四章'},null,at(2));assert.equal(store.markAllRead(()=>null,at(3)),1);const item=store.get('plugin','book')!;assert.equal(item.lastChapterCount,4);assert.equal(item.hasUpdate,false);assert.equal(store.markAllRead(()=>null,at(4)),0);
});

test('已读到最新章节的历史不会显示未读标记',()=>{
 const s=storage(),store=new FollowStore(s);store.add(input,at(1));
 const history={source:'plugin',comicId:'book',title:'漫画',chapterId:'4',chapterTitle:'第四章',chapterOrder:4,pageIndex:2,createdAt:at(1).toISOString(),lastReadAt:at(2).toISOString()};
 assert.equal(store.recordCheck('plugin','book',{count:4,title:'第四章'},history,at(2)),false);assert.equal(unreadFollowCount(store.get('plugin','book')!,history),0);
});

test('同一毫秒内追更基线变化后，不写入旧检测结果',()=>{
 const s=storage(),store=new FollowStore(s),snapshot=store.add(input,at(1));
 store.add({...input,chapterCount:5,latestTitle:'第五章'},at(1));
 assert.deepEqual(store.recordCheckIfUnchanged(snapshot,{count:3,title:'第三章'},null,at(2)),{applied:false,newUnread:false});
 const current=store.get('plugin','book')!;assert.equal(current.lastChapterCount,5);assert.equal(current.detectedChapterCount,5);
 assert.deepEqual(store.recordCheckIfUnchanged(current,{count:6,title:'第六章'},null,at(2)),{applied:true,newUnread:true});
});
