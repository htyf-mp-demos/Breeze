import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FollowStore} from '../src/reader/followStore';
import {visibleFollows} from '../src/reader/followList';
const input={source:'p',comicId:'a',title:'A',description:'',cover:{},creator:{},titleMeta:[],metadata:[],chapterCount:1,latestTitle:'一'};
test('未读筛选与阅读时间和更新时间排序',()=>{
 const data=new Map<string,string>(),store=new FollowStore({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);}});
 store.add(input,new Date('2026-01-01Z'));store.add({...input,comicId:'b',title:'B'},new Date('2026-01-02Z'));store.recordCheck('p','a',{count:2,title:'二'},null,new Date('2026-01-03Z'));
 const history=(source:string,id:string)=>id==='b'?{source,comicId:id,title:'B',chapterId:'1',chapterTitle:'一',chapterOrder:1,pageIndex:2,createdAt:'2026-01-01T00:00:00Z',lastReadAt:'2026-01-02T00:00:00Z'}:null;
 assert.deepEqual(visibleFollows(store.list(),history,'all','lastRead').map(x=>x.comicId),['b','a']);assert.deepEqual(visibleFollows(store.list(),history,'all','update').map(x=>x.comicId),['a','b']);assert.deepEqual(visibleFollows(store.list(),history,'unread','lastRead').map(x=>x.comicId),['a']);
});
