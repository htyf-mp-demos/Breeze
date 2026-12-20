import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FavoriteStore} from '../src/reader/favoriteStore';

test('收藏按图源隔离、倒序列举，取消后恢复保留创建时间',()=>{
  const data=new Map<string,string>();const storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);},getAllKeys:()=>[...data.keys()]};
  const store=new FavoriteStore(storage);
  const input={source:'a',comicId:'same',title:'漫画',description:'介绍',cover:{path:'a'},creator:{name:'作者'},titleMeta:[],metadata:[]};
  store.add(input,new Date('2026-01-01T00:00:00Z'));
  store.add({...input,source:'b',title:'另一个'},new Date('2026-01-02T00:00:00Z'));
  assert.deepEqual(store.list().map(item=>item.source),['b','a']);
  assert.equal(store.remove('a','same',new Date('2026-01-03T00:00:00Z')),true);
  assert.equal(store.get('a','same'),null);
  assert.equal(store.get('b','same')?.title,'另一个');
  const restored=store.add(input,new Date('2026-01-04T00:00:00Z'));
  assert.equal(restored.createdAt,'2026-01-01T00:00:00.000Z');
  assert.equal(new FavoriteStore(storage).list()[0].source,'a');
});

test('损坏数据被忽略，空身份不会保存',()=>{
  const data=new Map<string,string>([['reader-favorite:v1:broken','{']]);
  const store=new FavoriteStore({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);},getAllKeys:()=>[...data.keys()]});
  assert.deepEqual(store.list(),[]);
  assert.throws(()=>store.add({source:'',comicId:'x',title:'',description:'',cover:{},creator:{},titleMeta:[],metadata:[]}),/身份无效/);
});

test('收藏按实际时间排序，包含微秒和时区偏移',()=>{
  const data=new Map<string,string>(),store=new FavoriteStore({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);},getAllKeys:()=>[...data.keys()]});
  const input={source:'s',comicId:'a',title:'',description:'',cover:{},creator:{},titleMeta:[],metadata:[]};
  for(const id of ['a','b','c'])store.add({...input,comicId:id});
  for(const [id,time] of [['a','2026-01-01T00:00:00.000Z'],['b','2026-01-01T00:00:00.000001Z'],['c','2026-01-01T01:00:00+02:00']]){
    const key='reader-favorite:v1:'+JSON.stringify(['s',id]),record=JSON.parse(data.get(key)!);record.updatedAt=time;data.set(key,JSON.stringify(record));
  }
  assert.deepEqual(store.list().map(value=>value.comicId),['b','a','c']);
});
