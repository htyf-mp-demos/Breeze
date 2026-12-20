import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BaseNavigationContainer,createNavigationContainerRef} from '@react-navigation/core';
import {MainTabRoutes,ShelfTabRoutes} from '../src/navigation/TabRoutes';
import {TabNavigationBridge,tabTargetForScreen} from '../src/navigation/tabNavigationBridge';
import {SearchFlowNavigation} from '../src/navigation/searchFlowNavigation';
import {ManagedRouteView} from '../src/navigation/ManagedRouteView';
import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';
import {ReaderNavigation} from '../src/reader/readerNavigation';
import {ReaderRouteView} from '../src/reader/ReaderRouteView';
import {detailRouteAction} from '../src/reader/detailRouteAction';

jest.mock('@react-navigation/native',()=>({...require('@react-navigation/core'),...require('@react-navigation/routers')}));
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),Animated:{Value:class{stopAnimation(){}},View:c('AnimatedView')},AccessibilityInfo:{isReduceMotionEnabled:async()=>false,addEventListener:()=>({remove(){}})}};});
jest.mock('react-native-svg',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
const theme={dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}};

test('主页面映射到对应标签，详情和搜索不强行切换标签',()=>{
 for(const name of ['home','discover','more'])expect(tabTargetForScreen(name)).toEqual({main:name});
 expect(tabTargetForScreen('cloudFavorites')).toEqual({main:'cloud'});
 for(const name of ['favorites','history','downloads'])expect(tabTargetForScreen(name)).toEqual({main:'shelf',shelf:name});
 for(const name of ['detail','reader','search','offlineDetail'])expect(tabTargetForScreen(name)).toBeNull();
});

test('五个主入口和书架子页由真实 TabRouter 管理并保持首页实例',async()=>{
 const ref=createNavigationContainerRef();let homeMounts=0,homeUnmounts=0,chooseExternal;
 function Home(){React.useEffect(()=>{homeMounts++;return()=>homeUnmounts++;},[]);return React.createElement('Home');}
 function Harness(){
  const [selected,setSelected]=React.useState('home'),[shelf,setShelf]=React.useState('favorites');chooseExternal=setSelected;
  const shelfContent=<ShelfTabRoutes selected={selected==='shelf'?shelf:null} onSelect={setShelf} header={(tab,select)=><bar selected={tab}><button label="历史" onClick={()=>select('history')}/><button label="下载" onClick={()=>select('downloads')}/></bar>} favorites={<favorite/>} history={<history/>} downloads={<download/>}/>;
  return <MainTabRoutes selected={selected} onSelect={tab=>{setSelected(tab);return true;}} home={<Home/>} cloud={<cloud/>} shelf={shelfContent} discover={<discover/>} more={<more/>}/>;
 }
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><Harness/></BaseNavigationContainer>);});
 const tabs=()=>ref.getRootState();expect(tabs().routes.map(route=>route.name)).toEqual(['home','cloud','shelf','discover','more']);expect(tabs().routes[tabs().index].name).toBe('home');
 const press=async label=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);await act(async()=>node.props.onPress());};
 await press('书架');expect(tabs().routes[tabs().index].name).toBe('shelf');
 await act(async()=>tree.root.findAllByType('button').find(item=>item.props.label==='历史').props.onClick());
 let shelfState=tabs().routes.find(route=>route.name==='shelf').state;expect(shelfState.routes[shelfState.index].name).toBe('history');
 await act(async()=>tree.root.findAllByType('button').find(item=>item.props.label==='下载').props.onClick());
 shelfState=tabs().routes.find(route=>route.name==='shelf').state;expect(shelfState.routes[shelfState.index].name).toBe('downloads');
 await press('云收藏');await press('首页');expect(homeMounts).toBe(1);expect(homeUnmounts).toBe(0);
 await act(async()=>chooseExternal('more'));expect(tabs().routes[tabs().index].name).toBe('more');expect(ref.canGoBack()).toBe(false);
 await act(async()=>tree.unmount());expect(homeUnmounts).toBe(1);
});

test('图源切换拒绝时不切换主标签',async()=>{
 const ref=createNavigationContainerRef(),onSelect=jest.fn(()=>false);let tree;
 await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><MainTabRoutes selected="home" onSelect={onSelect} home={null} cloud={null} shelf={null} discover={null} more={null}/></BaseNavigationContainer>);});
 await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='云收藏').props.onPress());
 expect(onSelect).toHaveBeenCalledWith('cloud');let state=ref.getRootState();expect(state.routes[state.index].name).toBe('home');
 const {TabActions}=require('@react-navigation/routers');await act(async()=>ref.dispatch(TabActions.jumpTo('cloud')));state=ref.getRootState();expect(state.routes[state.index].name).toBe('home');expect(onSelect).toHaveBeenCalledTimes(2);
 await act(async()=>tree.unmount());
});

test('根栈覆盖主页时仍可恢复嵌套标签，返回不误出栈',async()=>{
 const {createNavigatorFactory,useNavigationBuilder}=require('@react-navigation/core');const {StackRouter,StackActions}=require('@react-navigation/routers');
 function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
 const Stack=createNavigatorFactory(StackView)(),ref=createNavigationContainerRef();let setSelected;
 function Main(){const [selected,setValue]=React.useState('home');setSelected=setValue;return <MainTabRoutes selected={selected} onSelect={tab=>{setValue(tab);return true;}} home={<home/>} cloud={<cloud/>} shelf={<shelf/>} discover={<discover/>} more={<more/>}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><Stack.Navigator><Stack.Screen name="Main" component={Main}/><Stack.Screen name="Detail">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('Detail')));
 await act(async()=>setSelected('shelf'));
 let state=ref.getRootState();expect(state.routes[state.index].name).toBe('Detail');let tabs=state.routes[0].state;expect(tabs.routes[tabs.index].name).toBe('shelf');
 await act(async()=>ref.goBack());state=ref.getRootState();expect(state.routes[state.index].name).toBe('Main');tabs=state.routes[0].state;expect(tabs.routes[tabs.index].name).toBe('shelf');
 await act(async()=>tree.unmount());
});

test('直接导航到标签时同步控制器，外层内容与导航焦点一致',async()=>{
 const {TabActions}=require('@react-navigation/routers');const ref=createNavigationContainerRef();let current;
 function App(){const [selected,setSelected]=React.useState('home');current=selected;return <MainTabRoutes selected={selected} onSelect={tab=>{setSelected(tab);return true;}} home={null} cloud={null} shelf={null} discover={null} more={null}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><App/></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(TabActions.jumpTo('discover')));expect(current).toBe('discover');
 await act(async()=>ref.dispatch(TabActions.jumpTo('more')));expect(current).toBe('more');expect(ref.canGoBack()).toBe(false);
 await act(async()=>tree.unmount());
});

test('搜索覆盖时直接定位书架子页，导航提交早于页面状态也不误触发标签操作',async()=>{
 const {createNavigatorFactory,useNavigationBuilder}=require('@react-navigation/core');const {StackRouter,StackActions}=require('@react-navigation/routers');
 function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
 const Stack=createNavigatorFactory(StackView)(),ref=createNavigationContainerRef(),mainBridge=new TabNavigationBridge(),shelfBridge=new TabNavigationBridge(),onSelect=jest.fn();let setScreen;
 function Main(){
  const [screen,setValue]=React.useState('home');setScreen=setValue;
  const selected=screen==='downloads'?'shelf':screen==='search'?null:screen;
  return <MainTabRoutes selected={selected} bridge={mainBridge} onSelect={tab=>{onSelect(tab);setValue(tab);return true;}} home={<home/>} cloud={<cloud/>} discover={<discover/>} more={<more/>} shelf={<ShelfTabRoutes selected={screen==='downloads'?'downloads':null} bridge={shelfBridge} onSelect={tab=>setValue(tab)} header={()=>null} favorites={<favorite/>} history={<history/>} downloads={<download/>}/>}/>;
 }
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><Stack.Navigator><Stack.Screen name="Main" component={Main}/><Stack.Screen name="SearchFlow">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 expect(mainBridge.jump('missing')).toBe(false);
 await act(async()=>{setScreen('search');ref.dispatch(StackActions.push('SearchFlow',{id:1}));});
 await act(async()=>expect(mainBridge.jump('shelf')).toBe(true));await act(async()=>expect(shelfBridge.jump('downloads')).toBe(true));
 let state=ref.getRootState(),tabs=state.routes[0].state,shelf=tabs.routes.find(route=>route.name==='shelf').state;
 expect(state.routes.at(-1).name).toBe('SearchFlow');expect(tabs.routes[tabs.index].name).toBe('shelf');expect(shelf.routes[shelf.index].name).toBe('downloads');expect(onSelect).not.toHaveBeenCalled();
 await act(async()=>setScreen('downloads'));await act(async()=>ref.goBack());state=ref.getRootState();tabs=state.routes[0].state;shelf=tabs.routes.find(route=>route.name==='shelf').state;
 expect(state.routes.at(-1).name).toBe('Main');expect(tabs.routes[tabs.index].name).toBe('shelf');expect(shelf.routes[shelf.index].name).toBe('downloads');expect(onSelect).not.toHaveBeenCalled();
 await act(async()=>tree.unmount());expect(mainBridge.jump('home')).toBe(false);expect(shelfBridge.jump('history')).toBe(false);
});

test('外部跳转已显示的主标签不会被旧页面状态覆盖',async()=>{
 const bridge=new TabNavigationBridge(),ref=createNavigationContainerRef(),onSelect=jest.fn();let setSelected;
 function App(){const [selected,setValue]=React.useState('home');setSelected=setValue;return <MainTabRoutes selected={selected} bridge={bridge} onSelect={tab=>{onSelect(tab);setValue(tab);return true;}} home={null} cloud={null} shelf={null} discover={null} more={null}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><App/></BaseNavigationContainer>);});
 await act(async()=>expect(bridge.jump('cloud')).toBe(true));let state=ref.getRootState();expect(state.routes[state.index].name).toBe('cloud');expect(onSelect).not.toHaveBeenCalled();
 await act(async()=>setSelected('cloud'));state=ref.getRootState();expect(state.routes[state.index].name).toBe('cloud');expect(onSelect).not.toHaveBeenCalled();
 await act(async()=>tree.unmount());
});

test('从搜索直接切到下载书架并关闭搜索栈',async()=>{
 const {createNavigatorFactory,useNavigationBuilder,useIsFocused}=require('@react-navigation/core');const {StackRouter,StackActions}=require('@react-navigation/routers');
 function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
 const Stack=createNavigatorFactory(StackView)(),ref=createNavigationContainerRef(),mainBridge=new TabNavigationBridge(),shelfBridge=new TabNavigationBridge(),searchController=new SearchFlowNavigation(),searchBridge=new ReaderRouteBridge();let setScreen,cleanups=0;
 const navigation={getState:()=>ref.getRootState(),push:(name,params)=>ref.dispatch(StackActions.push(name,params)),goBack:()=>ref.goBack()};
 searchBridge.publish({content:<search/>,active:true,beforeRemove:()=>true,onBack:()=>{cleanups++;}});
 function Main(){const [screen,setValue]=React.useState('home');setScreen=setValue;return <MainTabRoutes selected={screen==='search'?null:screen==='downloads'?'shelf':screen} bridge={mainBridge} onSelect={tab=>{setValue(tab);return true;}} home={<home/>} cloud={null} discover={null} more={null} shelf={<ShelfTabRoutes selected={screen==='downloads'?'downloads':null} bridge={shelfBridge} onSelect={setValue} header={()=>null} favorites={null} history={null} downloads={<download/>}/>}/>;}
 function Search({navigation:routeNavigation,route}){return <ManagedRouteView navigation={routeNavigation} bridge={searchBridge} focused={useIsFocused()} removalControl={action=>searchController.removal(route.params.id,action)}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><Stack.Navigator><Stack.Screen name="Main" component={Main}/><Stack.Screen name="SearchFlow" component={Search}/></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>{setScreen('search');ref.dispatch(StackActions.push('SearchFlow',{id:11}));});
 await act(async()=>expect(searchController.leave(navigation,()=>{setScreen('downloads');expect(mainBridge.jump('shelf')).toBe(true);expect(shelfBridge.jump('downloads')).toBe(true);})).toBe('left'));
 const state=ref.getRootState(),tabs=state.routes[0].state,shelf=tabs.routes.find(route=>route.name==='shelf').state;
 expect(state.routes.map(route=>route.name)).toEqual(['Main']);expect(tabs.routes[tabs.index].name).toBe('shelf');expect(shelf.routes[shelf.index].name).toBe('downloads');expect(cleanups).toBe(1);expect(searchController.observe(state,'downloads')).toBe('left');
 await act(async()=>tree.unmount());
});

test('阅读器直接退出到首页时先选中主页，随后移除中间详情',async()=>{
 const {createNavigatorFactory,useNavigationBuilder}=require('@react-navigation/core');const {StackRouter,StackActions}=require('@react-navigation/routers');
 function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
 const Stack=createNavigatorFactory(StackView)(),ref=createNavigationContainerRef(),mainBridge=new TabNavigationBridge(),readerController=new ReaderNavigation(),readerBridge=new ReaderRouteBridge();let setScreen;
 const navigation={getState:()=>ref.getRootState(),push:name=>ref.dispatch(StackActions.push(name)),goBack:()=>ref.goBack()};
 function Main(){const [screen,setValue]=React.useState('shelf');setScreen=setValue;return <MainTabRoutes selected={screen==='reader'?null:screen} bridge={mainBridge} onSelect={tab=>{setValue(tab);return true;}} home={<home/>} cloud={null} shelf={<shelf/>} discover={null} more={null}/>;}
 readerBridge.publish({content:<reader/>,active:true,onBack:()=>{throw new Error('主动退出不应重复返回');}});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><Stack.Navigator><Stack.Screen name="Main" component={Main}/><Stack.Screen name="Detail">{()=>null}</Stack.Screen><Stack.Screen name="Reader">{({navigation:routeNavigation})=><ReaderRouteView navigation={routeNavigation} bridge={readerBridge} controller={readerController}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('Detail')));await act(async()=>{setScreen('reader');readerController.open(navigation);});readerController.observe(ref.getRootState(),'reader');
 await act(async()=>expect(readerController.leave(navigation,()=>{setScreen('home');expect(mainBridge.jump('home')).toBe(true);})).toBe(true));
 let state=ref.getRootState(),tabs=state.routes[0].state;expect(state.routes.at(-1).name).toBe('Detail');expect(tabs.routes[tabs.index].name).toBe('home');
 expect(detailRouteAction('home',state.routes.map(route=>route.name),'Detail')).toBe('pop');await act(async()=>ref.goBack());state=ref.getRootState();tabs=state.routes[0].state;
 expect(state.routes.map(route=>route.name)).toEqual(['Main']);expect(tabs.routes[tabs.index].name).toBe('home');
 await act(async()=>tree.unmount());
});

test('云收藏返回搜索时直接入栈并保留原搜索来源',async()=>{
 const {createNavigatorFactory,useNavigationBuilder}=require('@react-navigation/core');const {StackRouter,StackActions}=require('@react-navigation/routers');
 function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
 const Stack=createNavigatorFactory(StackView)(),ref=createNavigationContainerRef(),controller=new SearchFlowNavigation();let screen='cloudFavorites',origin='more',pending=null;
 const navigation={getState:()=>ref.getRootState(),push:(name,params)=>ref.dispatch(StackActions.push(name,params)),goBack:()=>ref.goBack()};
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer theme={theme} ref={ref}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="SearchFlow">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>expect(controller.open(navigation,9,()=>{screen='search';pending=9;})).toBe('opened'));
 const state=ref.getRootState();expect(state.routes.map(route=>route.name)).toEqual(['Main','SearchFlow']);expect(state.routes.at(-1).params.id).toBe(9);expect(origin).toBe('more');expect(pending).toBe(9);expect(controller.observe(state,screen)).toBe('ready');
 await act(async()=>tree.unmount());
});
