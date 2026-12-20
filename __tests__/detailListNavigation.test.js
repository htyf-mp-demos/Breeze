import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BaseNavigationContainer,createNavigationContainerRef,createNavigatorFactory,useIsFocused,useNavigationBuilder,useNavigationState} from '@react-navigation/core';
import {StackActions,StackRouter} from '@react-navigation/routers';
import {DetailNavigation} from '../src/reader/detailNavigation';
import {DetailListNavigation} from '../src/reader/detailListNavigation';
import {DetailRouteView} from '../src/reader/DetailRouteView';
import {DetailListRouteBridge,DetailListRouteView} from '../src/reader/detailListRouteBridge';
import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';
import {detailListRouteAction} from '../src/reader/detailListRouteAction';
import {detailRouteAction} from '../src/reader/detailRouteAction';

jest.mock('@react-navigation/native',()=>({...require('@react-navigation/core'),...require('@react-navigation/routers')}));
global.IS_REACT_ACT_ENVIRONMENT=true;
function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
const Stack=createNavigatorFactory(StackView)();
const theme={dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}};

test('详情和嵌套列表直接切换，返回时恢复各自父页面与列表实例',async()=>{
 const ref=createNavigationContainerRef(),detailController=new DetailNavigation(),listController=new DetailListNavigation(),detailBridge=new ReaderRouteBridge(),listBridge=new DetailListRouteBridge();
 const navigation={getState:()=>ref.getRootState(),push:name=>ref.dispatch(StackActions.push(name)),goBack:()=>ref.goBack(),dispatch:action=>ref.dispatch(action)};
 let screen='detail',ids=[],origin='home',mounts=[],unmounts=[];
 function List({id}){React.useEffect(()=>{mounts.push(id);return()=>{unmounts.push(id);};},[id]);return <list id={id}/>;}
 const publish=()=>{
  detailBridge.publish({content:<detail origin={origin}/>,active:screen==='detail',depth:1,onBack:()=>detailController.leave(navigation,()=>{screen=origin==='list'?'detailList':'home';publish();})});
  listBridge.publish({contents:new Map(ids.map(id=>[id,<List key={id} id={id}/>])),activeId:screen==='detailList'?ids.at(-1):null,onBack:()=>{const id=ids.at(-1);listController.close(navigation,id,()=>{ids=ids.slice(0,-1);screen='detail';origin=ids.length?'list':'home';publish();});}});
 };
 function Detail({navigation:routeNavigation}){return <DetailRouteView navigation={routeNavigation} bridge={detailBridge} controller={detailController} focused={useIsFocused()} stackDepth={useNavigationState(state=>state.routes.filter(route=>route.name==='Detail').length)}/>;}
 function DetailList({navigation:routeNavigation,route}){return <DetailListRouteView navigation={routeNavigation} bridge={listBridge} controller={listController} id={route.params.id}/>;}
 publish();let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Detail" component={Detail}/><Stack.Screen name="DetailList" component={DetailList}/></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>detailController.open(navigation,1));detailController.waiting(ref.getRootState(),true);
 await act(async()=>expect(listController.open(navigation,detailController,11,()=>{ids=[11];screen='detailList';publish();})).toBe('opened'));
 expect(listController.waiting(ref.getRootState(),screen,ids)).toBe(false);expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','DetailList']);
 await act(async()=>{screen='detail';origin='list';publish();detailController.open(navigation,1);});detailController.waiting(ref.getRootState(),true);
 await act(async()=>expect(listController.open(navigation,detailController,22,()=>{ids=[11,22];screen='detailList';publish();})).toBe('opened'));
 expect(listController.waiting(ref.getRootState(),screen,ids)).toBe(false);expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','DetailList','DetailList']);expect(mounts).toEqual([11,22]);expect(unmounts).toEqual([]);
 await act(async()=>ref.goBack());expect(listController.waiting(ref.getRootState(),screen,ids)).toBe(false);expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','DetailList','Detail']);expect(ids).toEqual([11]);expect(unmounts).toEqual([22]);
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','DetailList']);expect(screen).toBe('detailList');
 await act(async()=>ref.goBack());expect(listController.waiting(ref.getRootState(),screen,ids)).toBe(false);expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail']);expect(ids).toEqual([]);expect(unmounts).toEqual([22,11]);
 await act(async()=>tree.unmount());
});

test('切换尚未提交时等待路由和快照一致，禁止重复操作',()=>{
 const list=new DetailListNavigation(),detail=new DetailNavigation(),state={index:0,routes:[{name:'Detail'}]},nav={getState:()=>state,push:jest.fn(),goBack:jest.fn(),dispatch:jest.fn()};
 const prepare=jest.fn();expect(list.open(nav,detail,7,prepare)).toBe('opened');expect(prepare).toHaveBeenCalledTimes(1);expect(list.open(nav,detail,8,prepare)).toBe('busy');expect(prepare).toHaveBeenCalledTimes(1);
 expect(detail.consumeRemoval('GO_BACK')).toBe(false);expect(detail.isLeaving()).toBe(true);expect(detail.consumeRemoval('REPLACE')).toBe(true);
 expect(list.queueBackIfWaiting()).toBe(true);expect(list.queueBackIfWaiting()).toBe(true);expect(list.takeQueuedBack()).toBe(false);
 expect(list.waiting(state,'detailList',[7])).toBe(true);
 expect(list.waiting({index:0,routes:[{name:'DetailList',params:{id:7}}]},'detail',[7])).toBe(true);
 expect(list.waiting({index:0,routes:[{name:'DetailList',params:{id:7}}]},'detailList',[7])).toBe(false);
 expect(list.takeQueuedBack()).toBe(true);expect(list.takeQueuedBack()).toBe(false);expect(list.queueBackIfWaiting()).toBe(false);
 state.routes=[{name:'DetailList',params:{id:7}}];expect(list.close(nav,7,()=>{})).toBe(true);
 expect(list.consumeRemoval(7,'GO_BACK')).toBe(false);expect(list.isRemoving(7)).toBe(true);expect(list.consumeRemoval(7,'REPLACE')).toBe(true);
});

test('详情正在退出时不回退到快照切换，无法直接导航时才允许调用方恢复',()=>{
 const list=new DetailListNavigation(),detail=new DetailNavigation(),state={index:0,routes:[{name:'Detail'}]},nav={getState:()=>state,push:jest.fn(),goBack:jest.fn(),dispatch:jest.fn()},prepare=jest.fn();
 expect(detail.leave(nav,()=>{})).toBe(true);
 expect(list.open(nav,detail,1,prepare)).toBe('busy');expect(prepare).not.toHaveBeenCalled();
 expect(detail.consumeRemoval('GO_BACK')).toBe(true);state.routes=[{name:'Main'}];
 expect(list.open(nav,detail,1,prepare)).toBe('unavailable');expect(prepare).not.toHaveBeenCalled();
});

test('图源切换取消旧快照等待，同时让已发出的替换完成并清理旧路由',async()=>{
 const ref=createNavigationContainerRef(),detailController=new DetailNavigation(),listController=new DetailListNavigation(),detailBridge=new ReaderRouteBridge(),listBridge=new DetailListRouteBridge();
 const navigation={getState:()=>ref.getRootState(),push:name=>ref.dispatch(StackActions.push(name)),goBack:()=>ref.goBack(),dispatch:action=>ref.dispatch(action)};
 let screen='detail',ids=[];
 const publish=()=>{
  detailBridge.publish({content:<detail/>,active:screen==='detail',depth:1,onBack:jest.fn()});
  listBridge.publish({contents:new Map(ids.map(id=>[id,<list key={id}/>])),activeId:screen==='detailList'?ids.at(-1):null,onBack:jest.fn()});
 };
 function Detail({navigation:routeNavigation}){return <DetailRouteView navigation={routeNavigation} bridge={detailBridge} controller={detailController}/>;}
 function DetailList({navigation:routeNavigation,route}){return <DetailListRouteView navigation={routeNavigation} bridge={listBridge} controller={listController} id={route.params.id}/>;}
 publish();let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Detail" component={Detail}/><Stack.Screen name="DetailList" component={DetailList}/></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>detailController.open(navigation,1));detailController.waiting(ref.getRootState(),true);
 await act(async()=>listController.open(navigation,detailController,7,()=>{
  ids=[7];screen='detailList';publish();expect(listController.queueBackIfWaiting()).toBe(true);
  listController.cancelWaiting();ids=[];screen='search';publish();
 }));
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','DetailList']);
 expect(listController.waiting(ref.getRootState(),screen,ids)).toBe(false);expect(listController.takeQueuedBack()).toBe(false);
 expect(detailListRouteAction(screen,ids,[7],'DetailList')).toEqual({kind:'pop'});
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main']);

 screen='detail';publish();await act(async()=>detailController.open(navigation,1));detailController.waiting(ref.getRootState(),true);
 await act(async()=>listController.open(navigation,detailController,8,()=>{ids=[8];screen='detailList';publish();}));
 expect(listController.waiting(ref.getRootState(),screen,ids)).toBe(false);
 await act(async()=>listController.close(navigation,8,()=>{
  ids=[];screen='detail';publish();expect(listController.queueBackIfWaiting()).toBe(true);
  listController.cancelWaiting();screen='search';publish();expect(listController.isRemoving(8)).toBe(true);
 }));
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail']);
 expect(listController.waiting(ref.getRootState(),screen,ids)).toBe(false);expect(listController.takeQueuedBack()).toBe(false);
 expect(detailRouteAction(screen,['Main','Detail'],'Detail')).toBe('pop');
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main']);
 await act(async()=>tree.unmount());
});
