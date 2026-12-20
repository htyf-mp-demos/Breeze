import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyAdvancedSearch,loadAdvancedSearch,multiSearchValues,searchSwitchValue} from '../src/plugin/advancedSearch';

test('高级搜索加载图源字段并以现有 extern 覆盖默认值',async()=>{
 let seen:unknown;const plugin={call:async(path:string,args:unknown[])=>{assert.equal(path,'getAdvancedSearchScheme');seen=args;return {scheme:{title:'选项',fields:[{key:'sort',kind:'choice',options:[{label:'最新',value:1},{label:'热门',value:2}]},{key:'tags',kind:'multiChoice',options:[]},{key:'enabled',kind:'switch'},{key:'query',kind:'text'}]},data:{values:{sort:1,tags:['默认'],enabled:false,query:'old'}}};}};
 const extern={sort:2,tags:{a:true,b:false},other:'keep'};const result=await loadAdvancedSearch(plugin,extern);assert.deepEqual(seen,[{extern}]);assert.equal(result.title,'选项');assert.equal(result.values.sort,2);assert.deepEqual(result.values.tags,['a']);
 const applied=applyAdvancedSearch(result,{...result.values,enabled:'1',query:42},extern);assert.deepEqual(applied,{sort:2,tags:['a'],other:'keep',enabled:true,query:'42'});
});

test('多选、开关和无搜索配置按源语义处理',async()=>{
 assert.deepEqual(multiSearchValues(['x',1,'']),['x','1']);assert.deepEqual(multiSearchValues({a:true,b:false,c:1}),['a']);assert.equal(searchSwitchValue('TRUE'),true);assert.equal(searchSwitchValue('0'),false);
 await assert.rejects(loadAdvancedSearch({call:async()=>({scheme:{fields:[]}})},{}),/不支持/);
});
