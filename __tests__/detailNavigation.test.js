import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BaseNavigationContainer,createNavigationContainerRef,createNavigatorFactory,useIsFocused,useNavigationBuilder,useNavigationState} from '@react-navigation/core';
import {StackActions,StackRouter} from '@react-navigation/routers';
import {DetailNavigation} from '../src/reader/detailNavigation';
import {DetailRouteView} from '../src/reader/DetailRouteView';
import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';

jest.mock('@react-navigation/native',()=>({...require('@react-navigation/core'),...require('@react-navigation/routers')}));
global.IS_REACT_ACT_ENVIRONMENT=true;
function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
const Stack=createNavigatorFactory(StackView)();
const theme={dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}};

test('普通和推荐详情直接入栈，系统返回逐级恢复父详情',async()=>{
 const ref=createNavigationContainerRef(),controller=new DetailNavigation(),bridge=new ReaderRouteBridge();
 const navigation={getState:()=>ref.getRootState(),push:name=>ref.dispatch(StackActions.push(name)),goBack:()=>ref.goBack()};
 let depth=1,screen='home',returns=0;
 const publish=()=>bridge.publish({content:<detail name={depth===1?'父':'子'}/>,active:screen==='detail',depth,onBack:()=>controller.leave(navigation,()=>{returns++;if(depth===2)depth=1;else screen='home';publish();})});
 function Detail({navigation:routeNavigation}){const focused=useIsFocused(),stackDepth=useNavigationState(state=>state.routes.filter(route=>route.name==='Detail').length);return <DetailRouteView navigation={routeNavigation} bridge={bridge} controller={controller} focused={focused} stackDepth={stackDepth}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Detail" component={Detail}/><Stack.Screen name="Reader">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>{screen='detail';publish();expect(controller.open(navigation,1)).toBe(true);expect(controller.open(navigation,1)).toBe(false);});
 expect(controller.waiting(ref.getRootState(),true)).toBe(false);expect(tree.root.findByType('detail').props.name).toBe('父');
 await act(async()=>{depth=2;publish();expect(controller.open(navigation,2)).toBe(true);});
 expect(controller.waiting(ref.getRootState(),true)).toBe(false);expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail','Detail']);expect(tree.root.findByType('detail').props.name).toBe('子');
 await act(async()=>ref.dispatch(StackActions.push('Reader')));expect(controller.leave(navigation,()=>{throw new Error('不能移除被覆盖的详情');})).toBe(false);await act(async()=>ref.goBack());
 await act(async()=>ref.goBack());expect(returns).toBe(1);expect(tree.root.findByType('detail').props.name).toBe('父');expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','Detail']);
 await act(async()=>ref.goBack());expect(returns).toBe(2);expect(screen).toBe('home');expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main']);
 await act(async()=>tree.unmount());
});

test('导航尚未提交时避免重复入栈，取消后不阻塞后续动作',()=>{
 const controller=new DetailNavigation(),state={index:0,routes:[{name:'Main'}]},navigation={getState:()=>state,push:jest.fn(),goBack:jest.fn()};
 expect(controller.open(navigation,1)).toBe(true);expect(controller.waiting(state,true)).toBe(true);expect(controller.open(navigation,1)).toBe(false);
 expect(controller.waiting(state,false)).toBe(false);expect(controller.open(navigation,1)).toBe(true);expect(navigation.push).toHaveBeenCalledTimes(2);
});
test('发现页漫画列表可打开详情，并返回原列表',()=>{
 const controller=new DetailNavigation(),state={index:1,routes:[{name:'Main'},{name:'DiscoverList'}]},navigation={getState:()=>state,push:jest.fn(),goBack:jest.fn()};
 expect(controller.open(navigation,1)).toBe(true);expect(navigation.push).toHaveBeenCalledWith('Detail');
 state.routes.push({name:'Detail'});state.index=2;expect(controller.waiting(state,true)).toBe(false);
 const restore=jest.fn();expect(controller.leave(navigation,restore)).toBe(true);expect(restore).toHaveBeenCalledTimes(1);expect(navigation.goBack).toHaveBeenCalledTimes(1);
});
test('发现页插件功能可打开漫画详情',()=>{
 const controller=new DetailNavigation(),state={index:1,routes:[{name:'Main'},{name:'DiscoverFunction'}]},navigation={getState:()=>state,push:jest.fn(),goBack:jest.fn()};
 expect(controller.open(navigation,1)).toBe(true);expect(navigation.push).toHaveBeenCalledWith('Detail');
});
