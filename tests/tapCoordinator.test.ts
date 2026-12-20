import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TapCoordinator} from '../src/reader/tapCoordinator';
const wait=()=>new Promise(resolve=>setTimeout(resolve,30));
test('未启用双击时单击立即执行，启用后双击不触发单击',async()=>{
  const taps=new TapCoordinator(15),actions:string[]=[];
  taps.tap({x:10,y:10},'off',()=>actions.push('single'),()=>actions.push('double'));
  assert.deepEqual(actions,['single']);
  taps.tap({x:10,y:10},'zoom',()=>actions.push('single'),()=>actions.push('double'));
  taps.tap({x:12,y:12},'zoom',()=>actions.push('single'),()=>actions.push('double'));
  await wait();assert.deepEqual(actions,['single','double']);
});
test('单击超时、远距离点击和取消均按各自规则处理',async()=>{
  const taps=new TapCoordinator(15,20),actions:string[]=[];
  taps.tap({x:0,y:0},'menu',()=>actions.push('first'),()=>actions.push('double'));
  taps.tap({x:100,y:100},'menu',()=>actions.push('second'),()=>actions.push('double'));
  assert.deepEqual(actions,['first']);await wait();assert.deepEqual(actions,['first','second']);
  taps.tap({x:0,y:0},'zoom',()=>actions.push('cancelled'),()=>{});taps.cancel();await wait();assert.deepEqual(actions,['first','second']);
});
