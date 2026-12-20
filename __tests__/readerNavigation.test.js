import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BaseNavigationContainer,createNavigationContainerRef,createNavigatorFactory,useNavigationBuilder} from '@react-navigation/core';
import {StackActions,StackRouter} from '@react-navigation/routers';
import {ReaderNavigation} from '../src/reader/readerNavigation';
import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';
import {ReaderRouteView} from '../src/reader/ReaderRouteView';
import {DetailRouteView} from '../src/reader/DetailRouteView';

global.IS_REACT_ACT_ENVIRONMENT=true;
function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
const Stack=createNavigatorFactory(StackView)();
const theme={dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}};

test('章节切换复用阅读路由；系统返回先关闭弹层，再回到详情',async()=>{
 const ref=createNavigationContainerRef(),controller=new ReaderNavigation(),bridge=new ReaderRouteBridge();
 const navigation={getState:()=>ref.getRootState(),push:name=>ref.dispatch(StackActions.push(name)),goBack:()=>ref.goBack()};
 let picker=true,screen='detail',cleanups=0;
 const back=()=>{if(picker){picker=false;return;}controller.leave(navigation,()=>{screen='detail';cleanups++;});};
 bridge.publish({content:<reader/>,active:true,onBack:back});let tree;
 await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Detail">{()=>null}</Stack.Screen><Stack.Screen name="Reader">{({navigation:routeNavigation})=><ReaderRouteView navigation={routeNavigation} bridge={bridge} controller={controller}/>}</Stack.Screen><Stack.Screen name="ImagePreview">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('Detail')));
 await act(async()=>{screen='reader';expect(controller.open(navigation)).toBe(true);expect(controller.open(navigation)).toBe(false);});
 controller.observe(ref.getRootState(),'reader');expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail','Reader']);
 await act(async()=>ref.dispatch(StackActions.push('ImagePreview')));expect(controller.leave(navigation,()=>cleanups++)).toBe(false);expect(cleanups).toBe(0);
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.at(-1).name).toBe('Reader');
 await act(async()=>ref.goBack());expect(picker).toBe(false);expect(ref.getRootState().routes.at(-1).name).toBe('Reader');
 await act(async()=>ref.goBack());expect(screen).toBe('detail');expect(cleanups).toBe(1);expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail']);
 await act(async()=>tree.unmount());
});

test('阅读器返回首页使用导航出栈，且下一次可重新入栈',async()=>{
 const ref=createNavigationContainerRef(),controller=new ReaderNavigation(),bridge=new ReaderRouteBridge();
 const navigation={getState:()=>ref.getRootState(),push:name=>ref.dispatch(StackActions.push(name)),goBack:()=>ref.goBack()};
 let destination='detail';bridge.publish({content:<reader/>,active:true,onBack:()=>{throw new Error('主动退出不应递归处理返回');}});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Reader">{({navigation:routeNavigation})=><ReaderRouteView navigation={routeNavigation} bridge={bridge} controller={controller}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>controller.open(navigation));controller.observe(ref.getRootState(),'reader');
 await act(async()=>expect(controller.leave(navigation,()=>{destination='home';})).toBe(true));
 expect(destination).toBe('home');expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main']);
 controller.observe(ref.getRootState(),'home');await act(async()=>expect(controller.open(navigation)).toBe(true));expect(ref.getRootState().routes.at(-1).name).toBe('Reader');
 await act(async()=>tree.unmount());
});

test('阅读器切换期间合并返回，并只放行预期的退出动作',()=>{
 const controller=new ReaderNavigation(),state={index:1,routes:[{name:'Main'},{name:'Detail'}]},nav={getState:()=>state,push:jest.fn(),goBack:jest.fn()};
 expect(controller.open(nav)).toBe(true);expect(controller.queueBackIfTransitioning()).toBe(true);expect(controller.queueBackIfTransitioning()).toBe(true);
 expect(controller.observe(state,'reader')).toBe('waiting');state.routes.push({name:'Reader'});state.index=2;
 expect(controller.observe(state,'detail')).toBe('waiting');expect(controller.observe(state,'reader')).toBe('ready');expect(controller.takeQueuedBack()).toBe(true);expect(controller.takeQueuedBack()).toBe(false);
 expect(controller.leave(nav,()=>{})).toBe(true);
 const block=jest.fn(),allow=jest.fn();controller.beforeRemove({preventDefault:block,data:{action:{type:'POP'}}},true,jest.fn());expect(block).toHaveBeenCalledTimes(1);
 controller.beforeRemove({preventDefault:allow,data:{action:{type:'GO_BACK'}}},true,jest.fn());expect(allow).not.toHaveBeenCalled();
 controller.beforeRemove({preventDefault:block,data:{action:{type:'GO_BACK'}}},true,jest.fn());expect(block).toHaveBeenCalledTimes(2);
 expect(controller.queueBackIfTransitioning()).toBe(true);expect(controller.observe(state,'detail')).toBe('waiting');state.routes.pop();state.index=1;
 expect(controller.observe(state,'detail')).toBe('left');expect(controller.takeQueuedBack()).toBe(true);
});

test('阅读路由延迟提交时系统返回不会先移除父详情',async()=>{
 const ref=createNavigationContainerRef(),controller=new ReaderNavigation(),readerBridge=new ReaderRouteBridge(),detailBridge=new ReaderRouteBridge();let pendingPush,screen='detail';
 const navigation={getState:()=>ref.getRootState(),push:name=>{pendingPush=()=>ref.dispatch(StackActions.push(name));},goBack:()=>ref.goBack()};
 detailBridge.publish({content:<detail/>,active:true,onBack:()=>{throw new Error('阅读路由提交前不能退出详情');}});
 readerBridge.publish({content:<reader/>,active:true,onBack:()=>{}});
 function Detail({navigation:routeNavigation}){return <DetailRouteView navigation={routeNavigation} bridge={detailBridge} holdForReader={()=>controller.isOpening()&&controller.queueBackIfTransitioning()}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Detail" component={Detail}/><Stack.Screen name="Reader">{({navigation:routeNavigation})=><ReaderRouteView navigation={routeNavigation} bridge={readerBridge} controller={controller}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('Detail')));expect(controller.open(navigation)).toBe(true);
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail']);expect(controller.takeQueuedBack()).toBe(false);
 screen='reader';await act(async()=>pendingPush());expect(controller.observe(ref.getRootState(),screen)).toBe('ready');expect(controller.takeQueuedBack()).toBe(true);
 await act(async()=>controller.leave(navigation,()=>{screen='detail';}));expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail']);expect(controller.observe(ref.getRootState(),screen)).toBe('left');
 await act(async()=>tree.unmount());
});
