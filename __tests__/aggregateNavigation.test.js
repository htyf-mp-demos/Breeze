import {aggregateBackAction,aggregateResultBackAction,keepSearchOriginOnSourceChange,searchFlowAction,shouldOpenImplicitSearchFlow,shouldOpenSearchAfterSourceChange,shouldPopRestoredSearchFlow} from '../src/navigation/aggregateNavigation';

test('聚合返回先取消待打开详情或待搜索图源，再恢复首页图源',()=>{
 const base={pendingDetailOrigin:undefined,pendingSourceSearch:false,parentSource:'home',currentSource:'other'};
 expect(aggregateBackAction({...base,pendingDetailOrigin:'aggregate',pendingSourceSearch:true})).toBe('cancelDetail');
 expect(aggregateBackAction({...base,pendingSourceSearch:true})).toBe('cancelSourceSearch');
 expect(aggregateBackAction(base)).toBe('restoreHome');
 expect(aggregateBackAction({...base,currentSource:'home'})).toBe('leave');
 expect(aggregateBackAction({...base,parentSource:undefined})).toBe('leave');
});
test('单图源结果返回先退出书签选择，再返回输入态并取消待打开详情',()=>{
 const base={bookmarkPicking:false,searchResultFromInput:false,pendingDetailOrigin:undefined};
 expect(aggregateResultBackAction({...base,bookmarkPicking:true,searchResultFromInput:true,pendingDetailOrigin:'search'})).toBe('cancelBookmark');
 expect(aggregateResultBackAction({...base,searchResultFromInput:true,pendingDetailOrigin:'search'})).toBe('editSearch');
 expect(aggregateResultBackAction({...base,pendingDetailOrigin:'search'})).toBe('cancelDetail');
 expect(aggregateResultBackAction({...base,pendingDetailOrigin:'aggregate'})).toBe('leave');
});

test('每次详情搜索创建独立路由，恢复父详情时先出栈',()=>{
 for(const top of ['Main','Follows','Aggregate','AggregateResult','DetailList','SearchFlow'])expect(searchFlowAction({screen:'search',searchOrigin:'detail',top,restoringParent:false,pendingId:4})).toBe('push');
 for(const top of ['Detail','Reader'])expect(searchFlowAction({screen:'search',searchOrigin:'detail',top,restoringParent:false,pendingId:4})).toBe('none');
 expect(searchFlowAction({screen:'search',searchOrigin:'detail',top:'SearchFlow',restoringParent:false,pendingId:null})).toBe('none');
 expect(searchFlowAction({screen:'detail',searchOrigin:'home',top:'SearchFlow',restoringParent:true,pendingId:null})).toBe('pop');
 expect(searchFlowAction({screen:'detail',searchOrigin:'detail',top:'SearchFlow',restoringParent:false,pendingId:null})).toBe('none');
});

test('取消尚未入栈的嵌套搜索时保留下方旧搜索路由',()=>{
 expect(shouldPopRestoredSearchFlow(true,2)).toBe(false);
 expect(shouldPopRestoredSearchFlow(true,null)).toBe(true);
 expect(shouldPopRestoredSearchFlow(false,null)).toBe(false);
});

test('主入口搜索入栈，离开搜索或切换书架时恢复主路由',()=>{
 for(const origin of ['home','cloudFavorites','discover','more']){
  expect(searchFlowAction({screen:'search',searchOrigin:origin,top:'Main',restoringParent:false,pendingId:7})).toBe('push');
  expect(searchFlowAction({screen:'search',searchOrigin:origin,top:'SearchFlow',restoringParent:false,pendingId:null})).toBe('none');
 }
 for(const screen of ['discover','more','home','cloudFavorites','favorites','history','downloads'])
  expect(searchFlowAction({screen,searchOrigin:null,top:'SearchFlow',restoringParent:false,pendingId:null})).toBe('pop');
 expect(searchFlowAction({screen:'detail',searchOrigin:'discover',top:'SearchFlow',restoringParent:false,pendingId:null})).toBe('none');
 expect(searchFlowAction({screen:'reader',searchOrigin:'more',top:'SearchFlow',restoringParent:false,pendingId:null})).toBe('none');
});

test('主入口搜索切换图源后保留返回来源，其他流程按原策略重置',()=>{
 expect(keepSearchOriginOnSourceChange('search',true,'discover')).toBe(true);
 expect(keepSearchOriginOnSourceChange('search',true,'more')).toBe(true);
 expect(keepSearchOriginOnSourceChange('search',true,'home')).toBe(true);
 expect(keepSearchOriginOnSourceChange('search',true,'cloudFavorites')).toBe(true);
 for(const origin of ['favorites','history','downloads'])expect(keepSearchOriginOnSourceChange('search',true,origin)).toBe(true);
 expect(keepSearchOriginOnSourceChange('search',false,'more')).toBe(false);
 expect(keepSearchOriginOnSourceChange('detail',true,'discover')).toBe(false);
 expect(keepSearchOriginOnSourceChange('search',true,'detail')).toBe(false);
});

test('没有显式入口的普通搜索也需要独立栈，已有路由或待入栈操作时不重复创建',()=>{
 const base={screen:'search',top:'Main',flowPresent:false,pendingId:null,aggregateResultPresent:false,aggregateResultOpen:false};
 expect(shouldOpenImplicitSearchFlow(base)).toBe(true);
 for(const change of [{screen:'home'},{top:'Aggregate'},{flowPresent:true},{pendingId:1},{aggregateResultPresent:true},{aggregateResultOpen:true}])
  expect(shouldOpenImplicitSearchFlow({...base,...change})).toBe(false);
});

test('图源切换在主页面时直接打开搜索，业务恢复或覆盖页存在时等待原流程',()=>{
 const base={screen:'more',top:'Main',flowPresent:false,aggregateOpen:false,aggregateResultPresent:false,pendingAction:false};
 for(const screen of ['home','cloudFavorites','favorites','history','downloads','discover','more'])expect(shouldOpenSearchAfterSourceChange({...base,screen})).toBe(true);
 for(const change of [{screen:'search'},{screen:'detail'},{top:'PluginManager'},{top:'Aggregate'},{flowPresent:true},{aggregateOpen:true},{aggregateResultPresent:true},{pendingAction:true}])expect(shouldOpenSearchAfterSourceChange({...base,...change})).toBe(false);
});
