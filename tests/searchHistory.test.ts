import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SearchHistoryStore} from '../src/plugin/searchHistory';

test('搜索历史持久化、去重、删除并保留输入大小写',()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 const store=new SearchHistoryStore(storage);assert.deepEqual(store.add('猫',false),['猫']);store.add('Cat',true);store.add(' 猫 ',true);
 assert.deepEqual(new SearchHistoryStore(storage).list(),['猫','Cat']);assert.deepEqual(store.add('   ',true),['猫','Cat']);assert.deepEqual(store.remove('猫'),['Cat']);assert.deepEqual(store.clear(),[]);
});
test('限制各入口记录数并忽略损坏数据',()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};const store=new SearchHistoryStore(storage);
 for(let i=0;i<301;i++)store.add(String(i),false);assert.equal(store.list().length,300);assert.equal(store.list()[0],'300');store.add('聚合',true);assert.equal(store.list().length,200);
 for(const key of data.keys())data.set(key,'bad json');assert.deepEqual(store.list(),[]);
});
