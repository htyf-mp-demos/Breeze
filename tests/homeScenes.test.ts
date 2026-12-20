import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectionTargetId,homeErrorMessage,loadHomeFilter,loadHomeScenePage,loadHomeTabs,parseHomePage,parseHomeTabs,resolveHomeFilter,visibleHomeChoiceLevels,type FilterOption} from '../src/plugin/homeScenes';
import {PluginInvocationError} from '../src/plugin/bundleDispatcher';

test('仅云收藏场景携带合并筛选后的文件夹 ID',()=>{
 const filter={core:{folderId:'chosen'},extern:{folderId:'extern'}};
 assert.equal(collectionTargetId({fnPath:'getCloudFavoriteData',core:{folderId:'old'},extern:{}},filter),'chosen');
 assert.equal(collectionTargetId({fnPath:'other',core:{},extern:{source:'cloudFavorite',folderId:42}},{core:{},extern:{}}),'42');
 assert.equal(collectionTargetId({fnPath:'other',core:{folderId:'unrelated'},extern:{}},filter),undefined);
 assert.equal(collectionTargetId({fnPath:'getCloudFavoriteData',core:{},extern:{folderId:'  '}},{core:{},extern:{}}),undefined);
});

test('首页标签、筛选默认值及分页请求遵循图源协议',async()=>{
 const calls:Array<[string,unknown[]]>=[];
 const plugin={async call(path:string,args:unknown[]){calls.push([path,args]);if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'hot',title:'热门',scene:{body:{request:{fnPath:'getList',core:{kind:'hot'},extern:{token:'x'}}},filter:{fnPath:'getFilter',core:{scene:'hot'}}}}]}};if(path==='getFilter')return {scheme:{fields:[{kind:'choice',key:'sort',label:'排序',options:[{label:'新',value:'new',result:{core:{order:'new'}}},{label:'热',value:'hot',result:{extern:{sort:'popular'}}}]}]},data:{values:{sort:'hot'}}};return {data:{items:[{id:'1',title:'漫画'}],hasReachedMax:true}};}};
 const tabs=await loadHomeTabs(plugin);assert.equal(tabs[0].title,'热门');const filter=await loadHomeFilter(plugin,tabs[0].filter!);const resolved=resolveHomeFilter(filter.fields,filter.defaults,{});assert.equal(resolved.values.sort,'hot');assert.deepEqual(resolved.extern,{sort:'popular'});
 const result=await loadHomeScenePage(plugin,tabs[0].request!,2,resolved);assert.equal(result.items[0].title,'漫画');assert.equal(result.hasReachedMax,true);assert.deepEqual(calls[2],['getList',[{page:2,kind:'hot',extern:{token:'x',sort:'popular'}}]]);
 const chosen=resolveHomeFilter(filter.fields,filter.defaults,{sort:'new'});assert.deepEqual(chosen.core,{order:'new'});
});

test('兼容 pages、旧版 list 与 raw 内容，空页结束分页',async()=>{
 const tabs=parseHomeTabs({data:{pages:[{title:'旧格式',scene:{list:{fn:'fetch',core:{page:9}}}}]}});assert.equal(tabs[0].id,'tab_0');assert.equal(tabs[0].request?.fnPath,'fetch');
 let value:unknown={data:{raw:{content:[{id:3,title:'旧漫画'}]}}};const plugin={call:async()=>value};const filter={core:{},extern:{}};
 const first=await loadHomeScenePage(plugin,tabs[0].request!,1,filter);assert.equal(first.items[0].id,'3');assert.equal(first.hasReachedMax,false);value={data:{items:[]}};assert.equal((await loadHomeScenePage(plugin,tabs[0].request!,2,filter)).hasReachedMax,true);
});

test('动态页面按节点 key 读取动作网格、热搜和漫画分区',()=>{
 const page={scheme:{body:{type:'list',children:[{type:'chip-list',key:'keywords'},{type:'action-grid',key:'tiles'},{type:'comic-section-list',key:'sections'},{type:'comic-grid',key:'missing'}]}},data:{keywords:[{label:'热搜',action:{type:'openSearch',payload:{keyword:'热搜'}}}],tiles:[{title:'漫画',action:{type:'openComicInfo',payload:{comicId:'id'}}}],sections:[{title:'推荐',items:[{id:'one'}]}]}};
 const node=parseHomePage(page);assert.equal(node.type,'list');assert.equal(node.children[0].items[0].label,'热搜');assert.equal(node.children[1].items[0].title,'漫画');assert.equal(node.children[2].items[0].title,'推荐');assert.deepEqual(node.children[3].items,[]);
 const tabs=parseHomeTabs({data:{tabs:[{id:'page',page,header:{actions:[{title:'更多',action:{type:'openSearch'}}]}}]}});assert.equal(tabs[0].actions[0].title,'更多');assert.equal(parseHomePage(tabs[0].page).children.length,4);
});

test('层级筛选只显示选中路径，隐藏单一父节点',()=>{
 const item=(value:string,children:FilterOption[]=[]):FilterOption=>({value,label:value,core:{},extern:{},children});
 const tree=[item('A',[item('A1'),item('A2')]),item('B',[item('B1'),item('B2')])];
 assert.deepEqual(visibleHomeChoiceLevels(tree,'A2').map(level=>[level.options.map(x=>x.value),level.selected]),[[['A','B'],'A'],[['A1','A2'],'A2']]);
 assert.deepEqual(visibleHomeChoiceLevels(tree,'B').map(level=>level.options.map(x=>x.value)),[['A','B'],['B1','B2']]);
 assert.deepEqual(visibleHomeChoiceLevels([item('root',tree)],'A1').map(level=>level.options.map(x=>x.value)),[['A','B'],['A1','A2']]);
});

test('首页图源错误显示原始消息而非 QuickJS 堆栈',()=>{
 assert.equal(homeErrorMessage(new PluginInvocationError('at bundle.js:12',null,null,'分页失败')),'分页失败');assert.equal(homeErrorMessage(new Error('网络失败')),'网络失败');
});

test('云收藏入口调用独立 bundle 并复用场景分页协议',async()=>{
 const calls:string[]=[];const plugin={call:async(path:string)=>{calls.push(path);return {data:{tabs:[{id:'cloud',title:'云端收藏',scene:{body:{request:{fnPath:'favorites',extern:{folder:'all'}}}}}]}};}};
 const tabs=await loadHomeTabs(plugin,'cloud');assert.deepEqual(calls,['getPluginCloudFavoritePagesBundle']);assert.equal(tabs[0].request?.fnPath,'favorites');assert.deepEqual(tabs[0].request?.extern,{folder:'all'});
});
