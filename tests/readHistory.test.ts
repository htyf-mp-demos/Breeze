import {test} from 'node:test';
import assert from 'node:assert/strict';
import {historyPageToIndex, ReadHistoryStore, resolveHistoryChapter, resolveOfflineHistory} from '../src/reader/readHistory';

test('按图源和漫画持久化章节及源端页码，重建后续读', () => {
  const values=new Map<string,string>();
  const storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
  const store=new ReadHistoryStore(storage);
  const item={source:'plugin',comicId:'c',title:'漫画',chapterId:'logical',chapterTitle:'第二话',chapterOrder:2,pageIndex:5};
  store.save(item,new Date('2026-01-01T00:00:00Z'));
  const updated=store.save({...item,pageIndex:7},new Date('2026-01-02T00:00:00Z'));
  const restored=new ReadHistoryStore(storage).get('plugin','c');
  assert.equal(restored?.createdAt,'2026-01-01T00:00:00.000Z');
  assert.equal(updated.lastReadAt,'2026-01-02T00:00:00.000Z');
  assert.equal(new ReadHistoryStore(storage).get('other','c'),null);
  const chapters=[{id:'first',name:'一',groupTitle:'',order:1,extern:{}},{id:'logical',requestId:'remote',name:'二',groupTitle:'',order:2,extern:{}}];
  assert.equal(resolveHistoryChapter(chapters,restored),1);
  assert.equal(resolveHistoryChapter(chapters,{...updated,chapterId:'missing'}),1);
  assert.equal(historyPageToIndex(restored!.pageIndex,10),5);
  assert.equal(historyPageToIndex(99,3),2);
  assert.equal(historyPageToIndex(1,3),0);
});

test('损坏历史和无效保存不覆盖有效数据',()=>{
  const values=new Map<string,string>();const store=new ReadHistoryStore({getString:key=>values.get(key),set:(key,value)=>values.set(key,value)});
  const item={source:'x',comicId:'y',title:'',chapterId:'c',chapterTitle:'',chapterOrder:1,pageIndex:2};
  store.save(item);
  assert.throws(()=>store.save({...item,pageIndex:0}),/无效/);
  assert.equal(store.get('x','y')?.pageIndex,2);
  values.set([...values.keys()][0],'{');
  assert.equal(store.get('x','y'),null);
});

test('历史按更新时间排序，软删除后可恢复并保留创建时间',()=>{
  const values=new Map<string,string>();
  const storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);},getAllKeys:()=>[...values.keys()]};
  const store=new ReadHistoryStore(storage);
  const item={source:'x',comicId:'a',title:'A',chapterId:'1',chapterTitle:'',chapterOrder:1,pageIndex:2};
  store.save(item,new Date('2026-01-01T00:00:00Z'));
  store.save({...item,source:'y',comicId:'b',title:'B'},new Date('2026-01-02T00:00:00Z'));
  values.set('unrelated','not json');values.set('reader-history:v1:broken','bad');
  assert.deepEqual(store.list().map(value=>value.title),['B','A']);
  assert.equal(store.remove('x','a',new Date('2026-01-03T00:00:00Z')),true);
  assert.equal(store.get('x','a'),null);
  assert.deepEqual(store.list().map(value=>value.title),['B']);
  const restored=store.save(item,new Date('2026-01-04T00:00:00Z'));
  assert.equal(restored.createdAt,'2026-01-01T00:00:00.000Z');
  assert.deepEqual(store.list().map(value=>value.title),['A','B']);
});

test('历史按实际时间排序并保留微秒差异',()=>{
  const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);},getAllKeys:()=>[...data.keys()]};
  const store=new ReadHistoryStore(storage),item={source:'s',comicId:'a',title:'A',chapterId:'1',chapterTitle:'',chapterOrder:1,pageIndex:2};
  for(const id of ['a','b','c'])store.save({...item,comicId:id,title:id});
  for(const [id,time] of [['a','2026-01-01T00:00:00.000Z'],['b','2026-01-01T00:00:00.000001Z'],['c','2026-01-01T01:00:00+02:00']]){
    const key='reader-history:v1:'+JSON.stringify(['s',id]),record=JSON.parse(data.get(key)!);record.updatedAt=time;data.set(key,JSON.stringify(record));
  }
  assert.deepEqual(store.list().map(value=>value.comicId),['b','a','c']);
});

test('在线阅读保留漫画元数据，离线更新页码不清除元数据',()=>{
  const values=new Map<string,string>();
  const store=new ReadHistoryStore({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}});
  const input={source:'s',comicId:'a',title:'漫画',chapterId:'1',chapterTitle:'第一章',chapterOrder:1,pageIndex:2};
  store.save({...input,description:'简介',cover:{path:'cover.jpg'},creator:{name:'作者'},titleMeta:[{name:'标题'}],metadata:[{name:'标签'}]},new Date('2026-01-01T00:00:00Z'));
  const result=store.save({...input,pageIndex:3},new Date('2026-01-02T00:00:00Z'));
  assert.equal(result.pageIndex,3);assert.equal(result.description,'简介');assert.deepEqual(result.cover,{path:'cover.jpg'});assert.deepEqual(result.metadata,[{name:'标签'}]);
  assert.deepEqual(store.get('s','a'),result);
});

test('异常时间字段不妨碍历史列表和其他漫画继续阅读',()=>{
  const values=new Map<string,string>();
  const storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);},getAllKeys:()=>[...values.keys()]};
  const store=new ReadHistoryStore(storage),item={source:'s',comicId:'a',title:'A',chapterId:'1',chapterTitle:'一',chapterOrder:1,pageIndex:3};
  store.save(item,new Date('2026-01-01T00:00:00Z'));store.save({...item,comicId:'b',title:'B'},new Date('2026-01-02T00:00:00Z'));
  const key='reader-history:v1:'+JSON.stringify(['s','b']),broken=JSON.parse(values.get(key)!);broken.updatedAt=42;values.set(key,JSON.stringify(broken));
  assert.deepEqual(store.list().map(value=>value.title),['B','A']);
  assert.equal(store.get('s','a')?.pageIndex,3);
  broken.lastReadAt={bad:true};values.set(key,JSON.stringify(broken));
  assert.deepEqual(store.list().map(value=>value.title),['A','B']);
});

test('损坏的展示字段回退为空字符串并保留章节和页码',()=>{
  const values=new Map<string,string>();
  const storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);},getAllKeys:()=>[...values.keys()]};
  const store=new ReadHistoryStore(storage),item={source:'s',comicId:'a',title:'A',chapterId:'1',chapterTitle:'一',chapterOrder:1,pageIndex:3};
  store.save(item,new Date('2026-01-01T00:00:00Z'));
  const key='reader-history:v1:'+JSON.stringify(['s','a']),broken=JSON.parse(values.get(key)!);
  broken.title={invalid:true};broken.chapterTitle=['invalid'];broken.createdAt={invalid:true};broken.lastReadAt=null;values.set(key,JSON.stringify(broken));
  const restored=store.list()[0];assert.equal(restored.title,'');assert.equal(restored.chapterTitle,'');assert.equal(restored.createdAt,'');assert.equal(restored.lastReadAt,'');
  assert.equal(restored.chapterId,'1');assert.equal(restored.pageIndex,3);
  assert.equal(store.save(item,new Date('2026-01-02T00:00:00Z')).createdAt,'2026-01-02T00:00:00.000Z');
});


test('离线续读按源端回退首章，同时沿用漫画级历史页码',()=>{
  const chapters=[{id:'1',name:'一',groupTitle:'',order:1,extern:{}},{id:'3',requestId:'remote3',name:'三',groupTitle:'',order:3,extern:{}}];
  const history={source:'x',comicId:'c',title:'',chapterId:'2',chapterTitle:'二',chapterOrder:2,pageIndex:12,createdAt:'',lastReadAt:''};
  assert.deepEqual(resolveOfflineHistory(chapters,history),{index:0,page:12,matched:false});
  assert.deepEqual(resolveOfflineHistory(chapters,{...history,chapterId:'remote3',chapterOrder:3}),{index:1,page:12,matched:true});
  assert.deepEqual(resolveOfflineHistory(chapters,null),{index:0,page:2,matched:false});
  assert.deepEqual(resolveOfflineHistory([],history),{index:-1,page:2,matched:false});
});
