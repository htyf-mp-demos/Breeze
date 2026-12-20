import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchAggregateSource} from '../src/plugin/aggregateSearch';

test('聚合查询第一页并保留关键词与 extern，完成后释放运行时',async()=>{
 let disposed=0;const calls:unknown[]=[];
 const result=await searchAggregateSource({id:'one',name:'一'},'关键词',{tag:'x'},async()=>({plugin:{call:async(path,args)=>{calls.push([path,args]);return {data:{paging:{page:1},items:[{id:'a',title:'漫画'}]}};}},dispose:()=>{disposed++;}}));
 assert.equal(result[0].title,'漫画');assert.deepEqual(calls,[['searchComic',[{keyword:'关键词',page:1,isSearchAggregate:false,extern:{tag:'x'}}]]]);assert.equal(disposed,1);
});
test('图源查询失败时仍释放运行时',async()=>{
 let disposed=0;await assert.rejects(searchAggregateSource({id:'broken',name:'故障'},'x',{},async()=>({plugin:{call:async()=>{throw Error('测试失败');}},dispose:()=>{disposed++;}})),/测试失败/);assert.equal(disposed,1);
});
test('取消初始化中的查询时，迟到的运行时被释放且不调用图源',async()=>{
 let resolveOpen!:(value:{plugin:{call:()=>Promise<unknown>};dispose:()=>void})=>void,disposed=0,calls=0;const controller=new AbortController();
 const pending=searchAggregateSource({id:'slow',name:'慢'},'x',{},()=>new Promise(resolve=>{resolveOpen=resolve;}),controller.signal);await Promise.resolve();controller.abort();await assert.rejects(pending,{name:'AbortError'});
 resolveOpen({plugin:{call:async()=>{calls++;return {};}},dispose:()=>{disposed++;}});await Promise.resolve();await Promise.resolve();assert.equal(disposed,1);assert.equal(calls,0);
});
test('取消查询释放对应运行时，不影响另一图源，晚到结果不可复活',async()=>{
 let disposed=0,otherDisposed=0,resolveSearch!:(value:unknown)=>void;const controller=new AbortController();let started!:()=>void;const ready=new Promise<void>(resolve=>{started=resolve;});
 const slow=searchAggregateSource({id:'slow',name:'慢'},'x',{},async()=>({plugin:{call:async()=>{started();return new Promise(resolve=>{resolveSearch=resolve;});}},dispose:()=>{disposed++;}}),controller.signal);
 const other=searchAggregateSource({id:'fast',name:'快'},'x',{},async()=>({plugin:{call:async()=>({data:{items:[{id:'ok',title:'成功'}]}})},dispose:()=>{otherDisposed++;}}));
 await ready;controller.abort();await assert.rejects(slow,{name:'AbortError'});assert.equal(disposed,1);assert.equal((await other)[0].id,'ok');assert.equal(otherDisposed,1);
 resolveSearch({data:{items:[{id:'late'}]}});await Promise.resolve();assert.equal(disposed,1);
});
test('预先取消时不初始化图源',async()=>{
 const controller=new AbortController();controller.abort();let opened=0;
 await assert.rejects(searchAggregateSource({id:'x',name:'x'},'x',{},async()=>{opened++;throw Error('unexpected');},controller.signal),{name:'AbortError'});assert.equal(opened,0);
});
