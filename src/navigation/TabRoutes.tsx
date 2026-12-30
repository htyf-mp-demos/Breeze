import React,{useLayoutEffect,useRef} from 'react';
import {View} from 'react-native';
import {TabActions,TabRouter,createNavigatorFactory,useNavigationBuilder} from '@react-navigation/native';
import {MainNavigation,type MainTab} from './MainNavigation';
import type {ShelfTab} from '../reader/ShelfTabs';
import type {TabNavigationBridge} from './tabNavigationBridge';

type Bar=(selected:string,select:(name:string)=>void)=>React.ReactNode;
type TabViewProps={children:React.ReactNode;selected:string|null;visible:boolean;onSelect:(name:string)=>boolean|void;onRouteChange:(name:string)=>boolean|void;bridge?:TabNavigationBridge;header?:Bar;footer?:Bar};

/** 不把标签历史当作 Android 返回栈；页面被隐藏时仍保留组件状态。 */
function RetainedTabNavigator({children,selected,visible,onSelect,onRouteChange,bridge,header,footer}:TabViewProps){
 const {state,navigation,descriptors,NavigationContent}=useNavigationBuilder(TabRouter,{children,backBehavior:'none'});
 const current=state.routes[state.index].name;
 // 外层恢复页面和导航器收到直接跳转都可能改变焦点，区分两种来源以避免互相覆盖。
 const previous=useRef({selected:null as string|null,current});
 const externalTarget=useRef<string|null>(null);
 useLayoutEffect(()=>bridge?.bind((name:string)=>{if(!state.routes.some(route=>route.name===name))return false;externalTarget.current=name;navigation.dispatch(TabActions.jumpTo(name));return true;}),[bridge,navigation,state.routes]);
 useLayoutEffect(()=>{const selectedChanged=previous.current.selected!==selected,routeChanged=previous.current.current!==current;previous.current={selected,current};if(externalTarget.current){if(selected===externalTarget.current&&current===externalTarget.current){externalTarget.current=null;return;}if(current===externalTarget.current&&(!selectedChanged||selected===null))return;externalTarget.current=null;}if(!selected)return;if(selectedChanged&&selected!==current){navigation.dispatch(TabActions.jumpTo(selected));return;}if(routeChanged&&current!==selected&&onRouteChange(current)===false)navigation.dispatch(TabActions.jumpTo(selected));},[selected,current,navigation,onRouteChange]);
 const choose=(name:string)=>{const route=state.routes.find(item=>item.name===name);if(!route)return;externalTarget.current=null;const event=navigation.emit({type:'tabPress',target:route.key,canPreventDefault:true});if(!(event as {defaultPrevented?:boolean}).defaultPrevented&&onSelect(name)!==false)navigation.dispatch(TabActions.jumpTo(name));};
 return <NavigationContent><View style={{flex:1,display:visible?'flex':'none'}}>{header?.(current,choose)}<View style={{flex:1}}>{state.routes.map((route,index)=><View key={route.key} style={{flex:1,display:index===state.index?'flex':'none'}} accessibilityElementsHidden={index!==state.index} importantForAccessibility={index===state.index?'auto':'no-hide-descendants'}>{descriptors[route.key].render()}</View>)}</View>{footer?.(current,choose)}</View></NavigationContent>;
}
const Tabs=createNavigatorFactory(RetainedTabNavigator)();

/** 五个主入口由标签导航器管理；搜索使用上层栈页面。 */
export function MainTabRoutes({locale,visibleTabs,legacy,instant,bottomInset,selected,onSelect,bridge,home,cloud,shelf,discover,more,dark=false}:{locale?:'zh_CN'|'en_US';visibleTabs?:readonly MainTab[];legacy?:boolean;instant?:boolean;bottomInset?:number;dark?:boolean;selected:MainTab|null;onSelect:(tab:MainTab)=>boolean;bridge?:TabNavigationBridge;home:React.ReactNode;cloud:React.ReactNode;shelf:React.ReactNode;discover:React.ReactNode;more:React.ReactNode}){
 return <Tabs.Navigator selected={selected} visible={selected!==null} bridge={bridge} onSelect={(name:string)=>onSelect(name as MainTab)} onRouteChange={(name:string)=>onSelect(name as MainTab)} footer={(name:string,select:(name:string)=>void)=><MainNavigation locale={locale} visible={visibleTabs} legacy={legacy} instant={instant} bottomInset={bottomInset} dark={dark} selected={name as MainTab} onSelect={select}/> }>
  <Tabs.Screen name="home">{()=>home}</Tabs.Screen><Tabs.Screen name="cloud">{()=>cloud}</Tabs.Screen><Tabs.Screen name="shelf">{()=>shelf}</Tabs.Screen><Tabs.Screen name="discover">{()=>discover}</Tabs.Screen><Tabs.Screen name="more">{()=>more}</Tabs.Screen>
 </Tabs.Navigator>;
}

/** 书架收藏、历史和下载是独立标签路由；标题栏由调用方提供。 */
export function ShelfTabRoutes({selected,onSelect,bridge,header,favorites,history,downloads}:{selected:ShelfTab|null;onSelect:(tab:ShelfTab)=>void;bridge?:TabNavigationBridge;header:(selected:ShelfTab,select:(tab:ShelfTab)=>void)=>React.ReactNode;favorites:React.ReactNode;history:React.ReactNode;downloads:React.ReactNode}){
 return <Tabs.Navigator selected={selected} visible={selected!==null} bridge={bridge} onSelect={(name:string)=>onSelect(name as ShelfTab)} onRouteChange={(name:string)=>onSelect(name as ShelfTab)} header={(name:string,select:(name:string)=>void)=>header(name as ShelfTab,select)}>
  <Tabs.Screen name="favorites">{()=>favorites}</Tabs.Screen><Tabs.Screen name="history">{()=>history}</Tabs.Screen><Tabs.Screen name="downloads">{()=>downloads}</Tabs.Screen>
 </Tabs.Navigator>;
}
