import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detailMetadata,detailSearchAction} from '../src/reader/detailMetadata';
test('读取标题元信息、标签和作者，保留图源动作及复制内容',()=>{
 const action={type:'openSearch',payload:{keyword:'猫',extern:{tag:'id'}}};
 const result=detailMetadata({titleMeta:[{name:'连载 中',onLongPress:'原 文'}],metadata:[{name:'类 型',value:[{name:'猫 科',onTap:action},{name:'  '},null]}],creator:{name:'作者',avatar:{url:'x'},onTap:action}});
 assert.equal(result.titleMeta[0].name,'连载 中');assert.equal(result.titleMeta[0].copyText,'原 文');
 assert.deepEqual(result.metadata,[{name:'类型',values:[{name:'猫科',copyText:'猫科',action}]}]);assert.equal(result.creator.name,'作者');assert.deepEqual(result.creator.action,action);
});
test('搜索动作保留来源及 extern，不将其他字段混入筛选',()=>{
 assert.deepEqual(detailSearchAction({type:'openSearch',payload:{keyword:'猫',source:'',extern:{category:'a'},other:'x'}},'source'),{source:'source',keyword:'猫',extern:{category:'a'}});
 assert.deepEqual(detailSearchAction({type:'openSearch',payload:{source:'other',extern:null}},'source'),{source:'other',keyword:'',extern:{}});assert.equal(detailSearchAction({type:'none'},'s'),null);
});

test('详情列表保留场景参数并在缺省图源时回退',async()=>{
 const {detailListAction}=await import('../src/reader/detailMetadata');
 const scene={title:'分类',body:{request:{fnPath:'list',core:{tag:'1'}}}};
 assert.deepEqual(detailListAction({type:'openComicList',payload:{scene}},'s'),{source:'s',title:'分类',scene:{...scene,source:'s'}});
 assert.equal(detailListAction({type:'openComicList',payload:{scene:{source:'other'}}},'s')?.source,'other');
 assert.equal(detailListAction({type:'none'},'s'),null);
});

test('详情列表动作转成可分页的原图源场景',async()=>{
 const {detailListAction}=await import('../src/reader/detailMetadata');
 const {parseHomeTabs,loadHomeScenePage}=await import('../src/plugin/homeScenes');
 const action={type:'openComicList',payload:{scene:{title:'作者作品',body:{request:{fnPath:'listByAuthor',core:{author:'a'},extern:{token:'b'}}}}}};
 const parsed=detailListAction(action,'source')!;
 const tab=parseHomeTabs({data:{tabs:[{id:'detail',title:parsed.title,scene:parsed.scene}]}})[0],calls:unknown[]=[];
 const result=await loadHomeScenePage({call:async(path,args)=>{calls.push([path,args]);return {data:{items:[{id:'x',title:'漫画'}],hasReachedMax:true}};}},tab.request!,2,{core:{},extern:{}});
 assert.deepEqual(calls,[['listByAuthor',[{page:2,author:'a',extern:{token:'b'}}]]]);assert.equal(result.items[0].title,'漫画');assert.equal(result.hasReachedMax,true);
});

test('动作类型去空白并保留源端可转换的图源和关键词',()=>{
 assert.deepEqual(detailSearchAction({type:'  openSearch  ',payload:{source:42,keyword:123,extern:{page:1}}},' parent '),{source:'42',keyword:'123',extern:{page:1}});
 assert.deepEqual(detailSearchAction({type:'openSearch',payload:{source:'  '}},' parent '),{source:'parent',keyword:'',extern:{}});
});
