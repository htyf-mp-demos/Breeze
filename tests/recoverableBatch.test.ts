import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';

function fixture(){
 const values=new Map<string,string>();let failKey='';
 return {values,fail:(key:string)=>{failKey=key;},raw:{getString:(key:string)=>values.get(key),getAllKeys:()=>[...values.keys()],set:(key:string,value:string)=>{if(key===failKey){failKey='';throw Error('模拟写入失败');}values.set(key,value);}}};
}
test('批量写入失败后在下一次读取前重放完整批次',()=>{
 const f=fixture();f.values.set('history','old');const storage=new RecoverableBatchStorage(f.raw);f.fail('favorite');
 assert.throws(()=>storage.commit([{key:'history',expected:'old',value:'new'},{key:'favorite',expected:null,value:'created'}]),/失败/);
 assert.equal(f.values.get('history'),'new');assert.equal(f.values.get('favorite'),undefined);
 const restarted=new RecoverableBatchStorage(f.raw);assert.equal(restarted.getString('history'),'new');assert.equal(restarted.getString('favorite'),'created');assert.deepEqual(restarted.getAllKeys().sort(),['favorite','history']);
});
test('写入前检查原值，恢复时发现外部修改不能覆盖',()=>{
 const f=fixture();f.values.set('a','old');const storage=new RecoverableBatchStorage(f.raw);
 assert.throws(()=>storage.commit([{key:'a',expected:'wrong',value:'new'}]),/已变化/);assert.equal(f.values.get('a'),'old');
 f.fail('b');assert.throws(()=>storage.commit([{key:'a',expected:'old',value:'new'},{key:'b',expected:null,value:'new'}]));f.values.set('a','outside');
 assert.throws(()=>storage.getString('b'),/发生变化/);assert.equal(f.values.get('a'),'outside');assert.equal(f.values.get('b'),undefined);
});
test('损坏日志和重复键会阻止读写，不破坏原有记录',()=>{
 const f=fixture();f.values.set('a','old');const storage=new RecoverableBatchStorage(f.raw);
 assert.throws(()=>storage.commit([{key:'a',expected:'old',value:'1'},{key:'a',expected:'old',value:'2'}]),/批次无效/);
 f.values.set('reader:sync:pending-batch:v1','broken');assert.throws(()=>storage.set('a','new'),/日志损坏/);assert.equal(f.values.get('a'),'old');
});
