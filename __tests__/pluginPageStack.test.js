import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {PluginPageStack} from '../src/navigation/PluginPageStack';

// 用 React Navigation 自身的 StackRouter 和 navigator builder 验证真实路由，
// 省去只能在设备上运行的手势与动画视图。
jest.mock('@react-navigation/native',()=>{
 const core=require('@react-navigation/core');
 return {...core,...require('@react-navigation/routers'),DefaultTheme:{dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}}};
});
jest.mock('@react-navigation/stack',()=>{
 const React=require('react');
 const {createNavigatorFactory,useNavigationBuilder}=require('@react-navigation/core');
 const {StackRouter}=require('@react-navigation/routers');
 function TestNavigator({children,screenOptions}){
  const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children,screenOptions});
  return <NavigationContent>{state.routes.map((route,index)=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;
 }
 return {createStackNavigator:createNavigatorFactory(TestNavigator)};
});
global.IS_REACT_ACT_ENVIRONMENT=true;

const tab=(id)=>({id,title:id,request:null,filter:null,page:{},actions:[]});
test('插件页面通过 React Navigation 入栈、逐级返回，并保留前一页',async()=>{
 const ref=React.createRef(),changes=[],mounts=[],unmounts=[];
 function Page({id}){React.useEffect(()=>{mounts.push(id);return()=>unmounts.push(id);},[id]);return <page id={id}/>;}
 let tree;
 await act(async()=>{tree=TestRenderer.create(<PluginPageStack ref={ref} onChange={routes=>changes.push(routes)} root={<Page id="root"/>} renderPage={({tab:entry})=><Page id={entry.id}/>}/>);});
 expect(ref.current.back()).toBe(false);
 await act(async()=>ref.current.push(tab('first')));
 await act(async()=>ref.current.push(tab('second')));
 expect(changes.at(-1).map(route=>route.tab.id)).toEqual(['first','second']);
 expect(new Set(changes.at(-1).map(route=>route.key)).size).toBe(2);
 expect(mounts).toEqual(['root','first','second']);expect(unmounts).toEqual([]);
 await act(async()=>{expect(ref.current.back()).toBe(true);});
 expect(changes.at(-1).map(route=>route.tab.id)).toEqual(['first']);expect(unmounts).toEqual(['second']);
 await act(async()=>ref.current.reset());
 expect(changes.at(-1)).toEqual([]);expect(unmounts).toEqual(['second','first']);
 await act(async()=>tree.unmount());
});
