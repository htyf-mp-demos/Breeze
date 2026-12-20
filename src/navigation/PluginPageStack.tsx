import React,{forwardRef,useImperativeHandle,useRef} from 'react';
import {BaseNavigationContainer,DefaultTheme,NavigationIndependentTree,StackActions,createNavigationContainerRef,type NavigationState} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import type {HomeTab} from '../plugin/homeScenes';

type PluginPageParams={Root:undefined;Page:{tab:HomeTab}};
const Stack=createStackNavigator<PluginPageParams>();

/** 已打开的插件页面及其由 React Navigation 分配的稳定路由键。 */
export interface PluginPageRoute {key:string;tab:HomeTab}
/** 页面栈只供当前首页或云收藏操作；返回值表示是否消费了返回事件。 */
export interface PluginPageStackHandle {push:(tab:HomeTab)=>void;back:()=>boolean;reset:()=>void}

/**
 * 插件动态页面使用独立的 JS 栈，保留前一页组件状态。
 * 宿主已经统一处理 Android 返回和树内浮层，因此这里使用不注册系统返回监听器的
 * BaseNavigationContainer，由外层按当前焦点调用 back，避免隐藏页面截获返回。
 */
export const PluginPageStack=forwardRef<PluginPageStackHandle,{
 root:React.ReactNode;
 renderPage:(route:PluginPageRoute)=>React.ReactNode;
 onChange:(routes:PluginPageRoute[])=>void;
 dark?:boolean;
}>(function PluginPageStack({root,renderPage,onChange,dark=false},ref){
 const navigation=useRef(createNavigationContainerRef<PluginPageParams>()).current;
 const latest=useRef(onChange);latest.current=onChange;
 const report=(state:NavigationState|undefined)=>{
  const routes=(state?.routes??[]).filter(route=>route.name==='Page').map(route=>({key:route.key,tab:(route.params as PluginPageParams['Page']).tab}));
  latest.current(routes);
 };
 useImperativeHandle(ref,()=>({
  push:tab=>{if(navigation.isReady())navigation.dispatch(StackActions.push('Page',{tab}));},
  back:()=>{if(!navigation.isReady()||!navigation.canGoBack())return false;navigation.goBack();return true;},
  reset:()=>{if(navigation.isReady()&&navigation.canGoBack())navigation.dispatch(StackActions.popToTop());},
 }),[navigation]);
 return <NavigationIndependentTree><BaseNavigationContainer theme={dark?{...DefaultTheme,dark:true,colors:{...DefaultTheme.colors,background:'#141218',card:'#141218',text:'#e6e0e9'}}:DefaultTheme} ref={navigation} onReady={()=>report(navigation.getRootState())} onStateChange={report}>
  <Stack.Navigator screenOptions={{headerShown:false,animation:'none',detachPreviousScreen:false,freezeOnBlur:false,cardStyle:{backgroundColor:dark?'#141218':'#fafafa'}}}>
   <Stack.Screen name="Root">{()=>root}</Stack.Screen>
   <Stack.Screen name="Page">{({route})=>renderPage({key:route.key,tab:route.params.tab})}</Stack.Screen>
  </Stack.Navigator>
 </BaseNavigationContainer></NavigationIndependentTree>;
});
