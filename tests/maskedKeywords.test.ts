import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterMaskedComics,MaskedKeywordStore} from '../src/plugin/maskedKeywords';

test('屏蔽词持久保存、去重及删除',()=>{
 const data=new Map<string,string>(),storage={getString:(k:string)=>data.get(k),set:(k:string,v:string)=>{data.set(k,v);}},store=new MaskedKeywordStore(storage);
 assert.deepEqual(store.add('  猫  '),['猫']);assert.deepEqual(store.add('猫'),['猫']);assert.deepEqual(store.add('  '),['猫']);assert.deepEqual(new MaskedKeywordStore(storage).list(),['猫']);assert.deepEqual(store.remove('猫'),[]);
});
test('大小写、繁简、标题副标题和元数据值名共同参与过滤',()=>{
 const items=[{data:{title:'繁體貓',metadata:[]}},{data:{title:'Good',subtitle:'SIDE STORY'}},{data:{title:'safe',metadata:[{value:[{name:'作家'}]}]}},{data:{title:'untouched'}}];
 assert.deepEqual(filterMaskedComics(items,['繁体猫','side','作家']).map(item=>item.data.title),['untouched']);assert.equal(items.length,4);assert.equal(filterMaskedComics(items,[]).length,4);
});
