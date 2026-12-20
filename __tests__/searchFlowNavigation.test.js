import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BaseNavigationContainer,createNavigationContainerRef,createNavigatorFactory,useNavigation,useNavigationBuilder,useIsFocused,useNavigationState} from '@react-navigation/core';
import {StackActions,StackRouter} from '@react-navigation/routers';
import {SearchFlowNavigation} from '../src/navigation/searchFlowNavigation';
import {ManagedRouteView} from '../src/navigation/ManagedRouteView';
import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';
import {searchFlowAction,shouldOpenImplicitSearchFlow,shouldOpenSearchAfterSourceChange} from '../src/navigation/aggregateNavigation';
import {useImplicitSearchFlow} from '../src/navigation/useImplicitSearchFlow';
import {DetailNavigation,detailDepthForNavigation} from '../src/reader/detailNavigation';
import {DetailRouteView} from '../src/reader/DetailRouteView';

jest.mock('@react-navigation/native',()=>({...require('@react-navigation/core'),...require('@react-navigation/routers')}));

global.IS_REACT_ACT_ENVIRONMENT=true;
function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
const Stack=createNavigatorFactory(StackView)();
const theme={dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}};

test('四个主入口直接打开搜索路由，返回各自来源',async()=>{
 const ref=createNavigationContainerRef(),controller=new SearchFlowNavigation(),bridge=new ReaderRouteBridge();
 const navigation={getState:()=>ref.getRootState(),push:(name,params)=>ref.dispatch(StackActions.push(name,params))};
 let screen='home',origin=null,pending=null;
 const publish=()=>bridge.publish({content:<search origin={origin}/>,active:screen==='search',onBack:()=>{screen=origin;origin=null;publish();}});
 function Search({navigation:routeNavigation}){return <ManagedRouteView navigation={routeNavigation} bridge={bridge} focused={useIsFocused()}/>;}
 publish();let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="SearchFlow" component={Search}/></Stack.Navigator></BaseNavigationContainer>);});
 for(const [i,source] of ['home','cloudFavorites','discover','more'].entries()){
  screen=source;
  await act(async()=>expect(controller.open(navigation,i+1,()=>{pending=i+1;origin=source;screen='search';publish();})).toBe('opened'));
  const state=ref.getRootState();expect(state.routes.map(route=>route.name)).toEqual(['Main','SearchFlow']);expect(state.routes[state.index].params.id).toBe(i+1);
  expect(controller.observe(state,screen)).toBe('ready');pending=null;
  expect(searchFlowAction({screen,searchOrigin:origin,top:'SearchFlow',restoringParent:false,pendingId:pending})).toBe('none');
  await act(async()=>ref.goBack());expect(screen).toBe(source);expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main']);
 }
 await act(async()=>tree.unmount());
});

test('入栈与内容尚未同时提交时不会重复打开，取消后不再等待',()=>{
 const controller=new SearchFlowNavigation(),state={index:0,routes:[{name:'Main'}]},navigation={getState:()=>state,push:jest.fn()},prepare=jest.fn();
 expect(controller.open(navigation,1,prepare)).toBe('opened');expect(controller.open(navigation,2,prepare)).toBe('busy');expect(prepare).toHaveBeenCalledTimes(1);
 expect(controller.queueBackIfOpening()).toBe(true);expect(controller.queueBackIfOpening()).toBe(true);expect(controller.takeQueuedBack()).toBe(false);
 expect(controller.observe(state,'search')).toBe('waiting');
 expect(shouldOpenImplicitSearchFlow({screen:'search',top:'Main',flowPresent:false,pendingId:1,aggregateResultPresent:false,aggregateResultOpen:false})).toBe(false);
 state.routes=[{name:'SearchFlow',params:{id:1}}];expect(controller.observe(state,'home')).toBe('waiting');
 controller.cancel();expect(controller.observe(state,'home')).toBe('none');expect(controller.takeQueuedBack()).toBe(false);
 expect(searchFlowAction({screen:'home',searchOrigin:null,top:'SearchFlow',restoringParent:false,pendingId:null})).toBe('pop');
 expect(controller.open(navigation,3,prepare)).toBe('unavailable');expect(prepare).toHaveBeenCalledTimes(1);
});

test('详情上直接打开搜索，返回后复用原详情和下方搜索路由',async()=>{
 const ref=createNavigationContainerRef(),controller=new SearchFlowNavigation(),bridge=new ReaderRouteBridge();
 const navigation={getState:()=>ref.getRootState(),push:(name,params)=>ref.dispatch(StackActions.push(name,params))};
 let screen='detail',origin=null,pending=null,mounts=0,unmounts=0;
 const publish=()=>bridge.publish({content:<search origin={origin}/>,active:screen==='search',beforeRemove:()=>{if(screen!=='search')return false;screen=origin;return true;},onBack:()=>{}});
 function Search({navigation:routeNavigation}){return <ManagedRouteView navigation={routeNavigation} bridge={bridge} focused={useIsFocused()}/>;}
 function Detail(){React.useEffect(()=>{mounts++;return()=>{unmounts++;};},[]);return <detail/>;}
 publish();let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="SearchFlow" component={Search}/><Stack.Screen name="Detail" component={Detail}/></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('SearchFlow',{id:1})));await act(async()=>ref.dispatch(StackActions.push('Detail')));
 const detailKey=ref.getRootState().routes.at(-1).key;expect(mounts).toBe(1);
 for(const [i,parent] of ['detail','offlineDetail'].entries()){
  screen=parent;origin=parent;
  await act(async()=>expect(controller.open(navigation,i+2,()=>{pending=i+2;screen='search';publish();},'detail')).toBe('opened'));
  let state=ref.getRootState();expect(state.routes.map(route=>route.name)).toEqual(['Main','SearchFlow','Detail','SearchFlow']);expect(state.routes[2].key).toBe(detailKey);
  expect(controller.queueBackIfOpening()).toBe(true);expect(controller.observe(state,screen)).toBe('ready');pending=null;expect(controller.takeQueuedBack()).toBe(true);
  await act(async()=>ref.goBack());expect(screen).toBe(parent);expect(ref.getRootState().routes.at(-1).name).toBe('SearchFlow');
  publish();expect(searchFlowAction({screen,searchOrigin:origin,top:'SearchFlow',restoringParent:true,pendingId:pending})).toBe('pop');
  await act(async()=>ref.goBack());state=ref.getRootState();expect(state.routes.map(route=>route.name)).toEqual(['Main','SearchFlow','Detail']);expect(state.routes[2].key).toBe(detailKey);expect(mounts).toBe(1);expect(unmounts).toBe(0);
 }
 await act(async()=>tree.unmount());expect(unmounts).toBe(1);
});

test('详情搜索结果进入新详情时计入保留的父详情，页面可见且返回结果',async()=>{
 const ref=createNavigationContainerRef(),detailController=new DetailNavigation(),detailBridge=new ReaderRouteBridge(),searchController=new SearchFlowNavigation();
 const navigation={getState:()=>ref.getRootState(),push:(name,params)=>ref.dispatch(StackActions.push(name,params)),goBack:()=>ref.goBack(),dispatch:action=>ref.dispatch(action)};
 let screen='detail',depth=1;
 const publish=()=>detailBridge.publish({content:<detail depth={depth}/>,active:screen==='detail',depth,onBack:()=>{}});
 function Detail({navigation:routeNavigation}){return <DetailRouteView navigation={routeNavigation} bridge={detailBridge} controller={detailController} focused={useIsFocused()} stackDepth={useNavigationState(state=>state.routes.filter(route=>route.name==='Detail').length)}/>;}
 publish();let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Detail" component={Detail}/><Stack.Screen name="SearchFlow">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>detailController.open(navigation,1));detailController.waiting(ref.getRootState(),true);
 await act(async()=>searchController.open(navigation,1,()=>{screen='search';publish();},'detail'));expect(searchController.observe(ref.getRootState(),screen)).toBe('ready');
 depth=detailDepthForNavigation(0,1,false);expect(depth).toBe(2);
 await act(async()=>{screen='detail';publish();expect(detailController.open(navigation,depth)).toBe(true);});detailController.waiting(ref.getRootState(),true);
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail','SearchFlow','Detail']);expect(tree.root.findAllByType('detail').map(item=>item.props.depth)).toEqual([2]);
 await act(async()=>searchController.open(navigation,2,()=>{screen='search';publish();},'detail'));expect(searchController.observe(ref.getRootState(),screen)).toBe('ready');
 depth=detailDepthForNavigation(0,2,false);await act(async()=>{screen='detail';publish();expect(detailController.open(navigation,depth)).toBe(true);});detailController.waiting(ref.getRootState(),true);
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail','SearchFlow','Detail','SearchFlow','Detail']);expect(tree.root.findAllByType('detail').map(item=>item.props.depth)).toEqual([3]);
 await act(async()=>detailController.leave(navigation,()=>{screen='search';publish();}));
 depth=2;await act(async()=>{screen='detail';publish();ref.goBack();});expect(tree.root.findAllByType('detail').map(item=>item.props.depth)).toEqual([2]);
 await act(async()=>detailController.leave(navigation,()=>{screen='search';publish();}));expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail','SearchFlow']);
 expect(detailDepthForNavigation(2,2,true)).toBe(6);
 await act(async()=>tree.unmount());
});

test('搜索系统返回直接出栈并恢复父详情，保留下方搜索',async()=>{
 const ref=createNavigationContainerRef(),controller=new SearchFlowNavigation(),bridge=new ReaderRouteBridge();
 const navigation={getState:()=>ref.getRootState(),push:(name,params)=>ref.dispatch(StackActions.push(name,params)),goBack:()=>ref.goBack()};
 let screen='detail',origin='detail',pending=null,cleanups=0;
 const back=()=>{if(controller.queueBackIfOpening())return;const prepare=()=>{screen=origin;origin=null;pending=null;};expect(controller.leave(navigation,prepare)).toBe('left');};
 const publish=()=>bridge.publish({content:<search/>,active:screen==='search',beforeRemove:()=>{if(screen!=='search')return false;back();return true;},onBack:()=>{cleanups++;}});
 function Search({navigation:routeNavigation,route}){return <ManagedRouteView navigation={routeNavigation} bridge={bridge} focused={useIsFocused()} removalControl={action=>controller.removal(route.params.id,action)}/>;}
 publish();let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Detail">{()=>null}</Stack.Screen><Stack.Screen name="SearchFlow" component={Search}/></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('SearchFlow',{id:1})));await act(async()=>ref.dispatch(StackActions.push('Detail')));
 await act(async()=>controller.open(navigation,2,()=>{pending=2;screen='search';publish();},'detail'));expect(controller.observe(ref.getRootState(),screen)).toBe('ready');pending=null;
 await act(async()=>ref.goBack());expect(screen).toBe('detail');expect(cleanups).toBe(1);
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','SearchFlow','Detail']);expect(controller.observe(ref.getRootState(),screen)).toBe('left');
 await act(async()=>tree.unmount());
});

test('搜索出栈提交期间只放行对应返回动作，并合并额外返回',()=>{
 const controller=new SearchFlowNavigation(),state={index:1,routes:[{name:'Main'},{name:'SearchFlow',params:{id:8}}]},navigation={getState:()=>state,push:jest.fn(),goBack:jest.fn()},prepare=jest.fn();
 expect(controller.leave(navigation,prepare)).toBe('left');expect(prepare).toHaveBeenCalledTimes(1);
 expect(controller.leave(navigation,prepare)).toBe('busy');expect(controller.removal(8,'POP')).toBe('block');expect(controller.removal(7,'GO_BACK')).toBe('delegate');
 expect(controller.removal(8,'GO_BACK')).toBe('allow');expect(controller.removal(8,'GO_BACK')).toBe('block');
 expect(controller.queueBackIfOpening()).toBe(true);expect(controller.observe(state,'detail')).toBe('waiting');
 state.index=0;expect(controller.observe(state,'detail')).toBe('left');expect(controller.takeQueuedBack()).toBe(true);expect(controller.takeQueuedBack()).toBe(false);
});

test('主页面图源切换直接创建搜索，兜底副作用不会重复入栈',async()=>{
 const ref=createNavigationContainerRef(),controller=new SearchFlowNavigation();let trigger,force,implicit=0,origin=null,pending=null;
 function Main(){
  const nav=useNavigation(),top=useNavigationState(state=>state.routes[state.index]?.name),flowPresent=useNavigationState(state=>state.routes.some(route=>route.name==='SearchFlow'));
  const [screen,setScreen]=React.useState('more'),[,rerender]=React.useState(0);force=()=>rerender(value=>value+1);
  useImplicitSearchFlow({screen,top,flowPresent,pendingId:pending,aggregateResultPresent:false,aggregateResultOpen:false,onOpen:()=>{implicit++;nav.dispatch(StackActions.push('SearchFlow',{id:99}));}});
  React.useEffect(()=>{if(controller.observe(nav.getState(),screen)==='ready')pending=null;},[screen,top,nav]);
  trigger=()=>{const state=nav.getState(),current=state.routes[state.index]?.name;if(shouldOpenSearchAfterSourceChange({screen,top:current,flowPresent,aggregateOpen:false,aggregateResultPresent:false,pendingAction:false}))controller.open({getState:()=>nav.getState(),push:(name,params)=>nav.dispatch(StackActions.push(name,params)),goBack:()=>nav.goBack()},7,()=>{pending=7;origin='more';setScreen('search');});};
  return null;
 }
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main" component={Main}/><Stack.Screen name="SearchFlow">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>trigger());expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','SearchFlow']);expect(ref.getRootState().routes.at(-1).params.id).toBe(7);expect(origin).toBe('more');expect(implicit).toBe(0);
 await act(async()=>force());expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','SearchFlow']);expect(implicit).toBe(0);
 await act(async()=>tree.unmount());
});
