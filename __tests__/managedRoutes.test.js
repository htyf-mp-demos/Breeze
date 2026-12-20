import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BaseNavigationContainer,createNavigationContainerRef,createNavigatorFactory,useNavigationBuilder} from '@react-navigation/core';
import {StackActions,StackRouter} from '@react-navigation/routers';
import {ManagedRouteView} from '../src/navigation/ManagedRouteView';
import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';
import {closePluginManagementRoutes} from '../src/navigation/pluginManagementNavigation';

global.IS_REACT_ACT_ENVIRONMENT=true;
function TestNavigator({children}){
 const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});
 return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;
}
const Stack=createNavigatorFactory(TestNavigator)();
const theme={dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}};
const Item=({label})=>React.createElement('Item',{label});

test('管理页和云端目录在真实路由栈中逐级返回，并在各自移除时取消请求',async()=>{
 const ref=createNavigationContainerRef(),manager=new ReaderRouteBridge(),cloud=new ReaderRouteBridge();
 const cancelManager=jest.fn(),cancelCloud=jest.fn(),latestCloud=jest.fn();
 manager.publish({content:<Item label="管理"/>,active:true,onBack:cancelManager});
 cloud.publish({content:<Item label="目录"/>,active:true,onBack:cancelCloud});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=> <Item label="首页"/>}</Stack.Screen><Stack.Screen name="PluginManager">{({navigation})=><ManagedRouteView bridge={manager} navigation={navigation}/>}</Stack.Screen><Stack.Screen name="PluginCloud">{({navigation})=><ManagedRouteView bridge={cloud} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('PluginManager')));
 await act(async()=>ref.dispatch(StackActions.push('PluginCloud')));
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','PluginManager','PluginCloud']);
 expect(cancelManager).not.toHaveBeenCalled();expect(cancelCloud).not.toHaveBeenCalled();
 await act(async()=>cloud.publish({content:<Item label="已刷新"/>,active:true,onBack:latestCloud}));
 expect(tree.root.findAllByType('Item').map(item=>item.props.label)).toContain('已刷新');
 await act(async()=>ref.goBack());
 expect(latestCloud).toHaveBeenCalledTimes(1);expect(cancelCloud).not.toHaveBeenCalled();expect(cancelManager).not.toHaveBeenCalled();
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','PluginManager']);
 await act(async()=>ref.goBack());expect(cancelManager).toHaveBeenCalledTimes(1);
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main']);
 await act(async()=>tree.unmount());
});

test('更新当前图源时可一次退出目录与管理页',async()=>{
 const ref=createNavigationContainerRef(),manager=new ReaderRouteBridge(),cloud=new ReaderRouteBridge(),cancelManager=jest.fn(),cancelCloud=jest.fn();
 manager.publish({content:null,active:true,onBack:cancelManager});cloud.publish({content:null,active:true,onBack:cancelCloud});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="PluginManager">{({navigation})=><ManagedRouteView bridge={manager} navigation={navigation}/>}</Stack.Screen><Stack.Screen name="PluginCloud">{({navigation})=><ManagedRouteView bridge={cloud} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('PluginManager')));await act(async()=>ref.dispatch(StackActions.push('PluginCloud')));
 const nav={getState:()=>ref.getRootState(),pop:count=>ref.dispatch(StackActions.pop(count))};
 await act(async()=>expect(closePluginManagementRoutes(nav)).toBe(2));
 expect(closePluginManagementRoutes(nav)).toBe(0);
 expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main']);expect(cancelManager).toHaveBeenCalledTimes(1);expect(cancelCloud).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});

test('栈顶不是图源管理页面时不影响其他导航',()=>{const navigation={getState:()=>({routes:[{name:'Main'},{name:'PluginManager'},{name:'ImagePreview'}]}),pop:jest.fn()};expect(closePluginManagementRoutes(navigation)).toBe(0);expect(navigation.pop).not.toHaveBeenCalled();});

test('登录页返回时先关闭滑块验证，随后返回图源设置',async()=>{
 const ref=createNavigationContainerRef(),settings=new ReaderRouteBridge(),login=new ReaderRouteBridge(),cancelSettings=jest.fn(),cancelLogin=jest.fn();let sliderOpen=true;
 settings.publish({content:<Item label="设置"/>,active:true,onBack:cancelSettings});
 login.publish({content:<Item label="登录"/>,active:true,beforeRemove:()=>{if(!sliderOpen)return false;sliderOpen=false;return true;},onBack:cancelLogin});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="PluginSettings">{({navigation})=><ManagedRouteView bridge={settings} navigation={navigation}/>}</Stack.Screen><Stack.Screen name="PluginLogin">{({navigation})=><ManagedRouteView bridge={login} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('PluginSettings')));await act(async()=>ref.dispatch(StackActions.push('PluginLogin')));
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.at(-1).name).toBe('PluginLogin');expect(sliderOpen).toBe(false);expect(cancelLogin).not.toHaveBeenCalled();
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.at(-1).name).toBe('PluginSettings');expect(cancelLogin).toHaveBeenCalledTimes(1);expect(cancelSettings).not.toHaveBeenCalled();
 await act(async()=>tree.unmount());
});

test('登录出栈的清理先于设置刷新，避免新请求被取消',async()=>{
 const {finishPluginLogin}=require('../src/navigation/pluginLoginNavigation');
 const ref=createNavigationContainerRef(),login=new ReaderRouteBridge(),calls=[];
 login.publish({content:null,active:true,onBack:()=>calls.push('cancel')});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="PluginSettings">{()=>null}</Stack.Screen><Stack.Screen name="PluginLogin">{({navigation})=><ManagedRouteView bridge={login} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('PluginLogin')));
 await act(async()=>finishPluginLogin('pluginSettings',{back:()=>ref.goBack(),settings:()=>calls.push('settings'),home:()=>{},cloud:()=>{},detailList:()=>{}}));
 expect(calls).toEqual(['cancel','settings']);
 await act(async()=>tree.unmount());
});

test('追更列表的待打开图源先取消；详情返回后保留追更路由',async()=>{
 const {DetailRouteView}=require('../src/reader/DetailRouteView');
 const {detailRouteAction}=require('../src/reader/detailRouteAction');
 const ref=createNavigationContainerRef(),follows=new ReaderRouteBridge(),detail=new ReaderRouteBridge(),closeFollow=jest.fn(),backDetail=jest.fn();
 let pending=true;
 follows.publish({content:<Item label="追更"/>,active:true,beforeRemove:()=>{if(!pending)return false;pending=false;return true;},onBack:closeFollow});
 detail.publish({content:<Item label="详情"/>,active:true,onBack:backDetail});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Follows">{({navigation})=><ManagedRouteView bridge={follows} navigation={navigation}/>}</Stack.Screen><Stack.Screen name="Detail">{({navigation})=><DetailRouteView bridge={detail} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('Follows')));
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.at(-1).name).toBe('Follows');expect(pending).toBe(false);expect(closeFollow).not.toHaveBeenCalled();
 let routes=ref.getRootState().routes.map(route=>route.name);expect(detailRouteAction('detail',routes,routes.at(-1))).toBe('push');
 await act(async()=>ref.dispatch(StackActions.push('Detail')));
 await act(async()=>ref.goBack());expect(backDetail).toHaveBeenCalledTimes(1);expect(ref.getRootState().routes.at(-1).name).toBe('Detail');
 await act(async()=>detail.publish({content:null,active:false,onBack:backDetail}));
 routes=ref.getRootState().routes.map(route=>route.name);expect(detailRouteAction('more',routes,routes.at(-1))).toBe('pop');
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.at(-1).name).toBe('Follows');expect(closeFollow).not.toHaveBeenCalled();
 await act(async()=>ref.goBack());expect(closeFollow).toHaveBeenCalledTimes(1);expect(ref.getRootState().routes.at(-1).name).toBe('Main');
 await act(async()=>tree.unmount());
});

test('搜索书签重放暂时出栈，返回书签后真正退出才清理搜索',async()=>{
 const {BookmarkRouteLifecycle}=require('../src/navigation/bookmarkRouteLifecycle');
 const ref=createNavigationContainerRef(),bridge=new ReaderRouteBridge(),lifecycle=new BookmarkRouteLifecycle(),cleanup=jest.fn();
 let pending=false,replays=0,origin='discover';
 bridge.publish({content:<Item label="书签"/>,active:true,beforeRemove:()=>{if(!pending)return false;pending=false;return true;},onBack:()=>{if(lifecycle.didRemove()==='exit'){origin=lifecycle.takeParentOrigin();cleanup();}}});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Bookmarks">{({navigation})=><ManagedRouteView bridge={bridge} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 expect(lifecycle.willOpen(origin)).toBe(true);await act(async()=>ref.dispatch(StackActions.push('Bookmarks')));
 pending=true;await act(async()=>ref.goBack());expect(pending).toBe(false);expect(ref.getRootState().routes.at(-1).name).toBe('Bookmarks');
 if(pending)replays++;expect(replays).toBe(0);
 expect(lifecycle.willReplay()).toBe(true);await act(async()=>ref.goBack());expect(cleanup).not.toHaveBeenCalled();expect(ref.getRootState().routes.at(-1).name).toBe('Main');origin='bookmarks';
 expect(lifecycle.willOpen()).toBe(true);await act(async()=>ref.dispatch(StackActions.push('Bookmarks')));
 await act(async()=>ref.goBack());expect(cleanup).toHaveBeenCalledTimes(1);expect(origin).toBe('discover');expect(ref.getRootState().routes.at(-1).name).toBe('Main');
 origin='more';expect(lifecycle.willOpen(origin)).toBe(true);await act(async()=>ref.dispatch(StackActions.push('Bookmarks')));
 await act(async()=>ref.goBack());expect(origin).toBe('more');expect(cleanup).toHaveBeenCalledTimes(2);
 await act(async()=>tree.unmount());
});

test('聚合搜索进入单图源结果和详情后逐级返回，保留聚合页面实例',async()=>{
 const {DetailRouteView}=require('../src/reader/DetailRouteView');const {detailRouteAction}=require('../src/reader/detailRouteAction');
 const ref=createNavigationContainerRef(),aggregate=new ReaderRouteBridge(),result=new ReaderRouteBridge(),detail=new ReaderRouteBridge(),cancelResult=jest.fn(),cancelAggregate=jest.fn(),backDetail=jest.fn();let mounted=0,unmounted=0;
 function Probe(){React.useEffect(()=>{mounted++;return()=>{unmounted++;};},[]);return <Item label="聚合结果"/>;}
 aggregate.publish({content:<Probe/>,active:true,onBack:cancelAggregate});result.publish({content:<Item label="单图源"/>,active:true,onBack:cancelResult});detail.publish({content:<Item label="详情"/>,active:true,onBack:backDetail});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Aggregate">{({navigation})=><ManagedRouteView bridge={aggregate} navigation={navigation}/>}</Stack.Screen><Stack.Screen name="AggregateResult">{({navigation})=><ManagedRouteView bridge={result} navigation={navigation}/>}</Stack.Screen><Stack.Screen name="Detail">{({navigation})=><DetailRouteView bridge={detail} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('Aggregate')));await act(async()=>ref.dispatch(StackActions.push('AggregateResult')));
 let routes=ref.getRootState().routes.map(route=>route.name);expect(detailRouteAction('detail',routes,routes.at(-1))).toBe('push');
 await act(async()=>ref.dispatch(StackActions.push('Detail')));expect(mounted).toBe(1);expect(unmounted).toBe(0);
 await act(async()=>ref.goBack());expect(backDetail).toHaveBeenCalledTimes(1);
 await act(async()=>detail.publish({content:null,active:false,onBack:backDetail}));await act(async()=>ref.goBack());
 expect(ref.getRootState().routes.at(-1).name).toBe('AggregateResult');
 await act(async()=>ref.goBack());expect(cancelResult).toHaveBeenCalledTimes(1);expect(ref.getRootState().routes.at(-1).name).toBe('Aggregate');expect(unmounted).toBe(0);
 await act(async()=>ref.goBack());expect(cancelAggregate).toHaveBeenCalledTimes(1);expect(unmounted).toBe(1);
 await act(async()=>tree.unmount());
});

test('详情列表通过真实路由逐级返回并保持父列表组件状态',async()=>{
 const {DetailListRouteBridge,DetailListRouteView}=require('../src/reader/detailListRouteBridge');
 const ref=createNavigationContainerRef(),bridge=new DetailListRouteBridge(),back=jest.fn(),mounts=[],unmounts=[];
 function Probe({id}){React.useEffect(()=>{mounts.push(id);return()=>unmounts.push(id);},[id]);return <Item label={`列表${id}`}/>;}
 const contents=new Map([[11,<Probe id={11}/>],[22,<Probe id={22}/>]]);
 bridge.publish({contents,activeId:11,onBack:back});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="DetailList">{({navigation,route})=><DetailListRouteView navigation={navigation} bridge={bridge} id={route.params.id}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('DetailList',{id:11})));
 await act(async()=>bridge.publish({contents,activeId:22,onBack:back}));await act(async()=>ref.dispatch(StackActions.push('DetailList',{id:22})));
 expect(mounts).toEqual([11,22]);expect(unmounts).toEqual([]);
 await act(async()=>ref.goBack());expect(back).toHaveBeenCalledTimes(1);expect(ref.getRootState().routes.at(-1).params.id).toBe(22);
 await act(async()=>bridge.publish({contents,activeId:null,onBack:back}));await act(async()=>ref.goBack());expect(unmounts).toEqual([22]);expect(ref.getRootState().routes.at(-1).params.id).toBe(11);
 await act(async()=>tree.unmount());expect(unmounts).toEqual([22,11]);
});

test('多层详情搜索拥有独立路由，只由当前搜索处理返回',async()=>{
 const {useIsFocused}=require('@react-navigation/core');
 const ref=createNavigationContainerRef(),bridge=new ReaderRouteBridge(),attempt=jest.fn(),removed=jest.fn();let searching=true;
 bridge.publish({content:<Item label="搜索"/>,active:true,beforeRemove:()=>{if(!searching)return false;attempt();return true;},onBack:removed});
 function Flow({navigation}){const focused=useIsFocused();return <ManagedRouteView bridge={bridge} navigation={navigation} focused={focused}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="SearchFlow" component={Flow}/></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('SearchFlow',{id:1})));await act(async()=>ref.dispatch(StackActions.push('SearchFlow',{id:2})));
 expect(tree.root.findAllByType('Item')).toHaveLength(1);
 await act(async()=>ref.goBack());expect(attempt).toHaveBeenCalledTimes(1);expect(ref.getRootState().routes.at(-1).params.id).toBe(2);expect(removed).not.toHaveBeenCalled();
 searching=false;await act(async()=>ref.goBack());expect(removed).toHaveBeenCalledTimes(1);expect(ref.getRootState().routes.at(-1).params.id).toBe(1);
 await act(async()=>tree.unmount());
});

test('主入口搜索拥有栈返回，并可切换到书架',async()=>{
 const {searchFlowAction}=require('../src/navigation/aggregateNavigation');
 const ref=createNavigationContainerRef(),bridge=new ReaderRouteBridge();let screen='more',origin=null,pendingId=null,removed=0;
 const snapshot=()=>bridge.publish({content:<Item label="搜索"/>,active:screen==='search',beforeRemove:()=>{if(screen!=='search')return false;screen=origin;origin=null;return true;},onBack:()=>removed++});
 const sync=()=>{const state=ref.getRootState(),top=state.routes[state.index].name,action=searchFlowAction({screen,searchOrigin:origin,top,restoringParent:false,pendingId});if(action==='push'){const id=pendingId;pendingId=null;ref.dispatch(StackActions.push('SearchFlow',{id}));}else if(action==='pop')ref.goBack();};
 snapshot();let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="SearchFlow">{({navigation})=><ManagedRouteView bridge={bridge} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>{origin='more';screen='search';pendingId=1;snapshot();sync();});expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','SearchFlow']);
 await act(async()=>ref.goBack());expect(screen).toBe('more');expect(ref.getRootState().routes.at(-1).name).toBe('SearchFlow');
 await act(async()=>{snapshot();sync();});expect(ref.getRootState().routes.at(-1).name).toBe('Main');expect(removed).toBe(1);
 await act(async()=>{origin='discover';screen='search';pendingId=2;snapshot();sync();});
 await act(async()=>{screen='downloads';snapshot();sync();});expect(ref.getRootState().routes.at(-1).name).toBe('Main');expect(screen).toBe('downloads');expect(removed).toBe(2);
 await act(async()=>tree.unmount());
});

test('图源切换产生的普通搜索只入栈一次，覆盖和返回后保留搜索路由',async()=>{
 const {useNavigation,useNavigationState}=require('@react-navigation/core');
 const {useImplicitSearchFlow}=require('../src/navigation/useImplicitSearchFlow');
 const ref=createNavigationContainerRef();let setScreen,rerender,opened=0,origin=null;
 function Main(){
  const nav=useNavigation(),top=useNavigationState(state=>state.routes[state.index]?.name),flowPresent=useNavigationState(state=>state.routes.some(route=>route.name==='SearchFlow'));
  const [screen,setValue]=React.useState('more'),[,force]=React.useState(0);setScreen=setValue;rerender=()=>force(v=>v+1);
  useImplicitSearchFlow({screen,top,flowPresent,pendingId:null,aggregateResultPresent:false,aggregateResultOpen:false,onOpen:()=>{opened++;origin='more';nav.dispatch(StackActions.push('SearchFlow',{id:opened}));}});
  return null;
 }
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main" component={Main}/><Stack.Screen name="SearchFlow">{()=>null}</Stack.Screen><Stack.Screen name="PluginManager">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>setScreen('search'));expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main','SearchFlow']);expect(origin).toBe('more');expect(opened).toBe(1);
 await act(async()=>rerender());expect(opened).toBe(1);
 await act(async()=>ref.dispatch(StackActions.push('PluginManager')));await act(async()=>ref.goBack());expect(ref.getRootState().routes.at(-1).name).toBe('SearchFlow');expect(opened).toBe(1);
 await act(async()=>{setScreen('more');ref.goBack();});expect(ref.getRootState().routes.map(route=>route.name)).toEqual(['Main']);expect(opened).toBe(1);
 await act(async()=>tree.unmount());
});

test('聚合详情、嵌套列表和详情搜索沿真实路由栈返回父页面',async()=>{
 const {detailListRouteAction}=require('../src/reader/detailListRouteAction');
 const {detailRouteAction}=require('../src/reader/detailRouteAction');
 const {searchFlowAction}=require('../src/navigation/aggregateNavigation');
 const ref=createNavigationContainerRef();let tree;
 await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Aggregate">{()=>null}</Stack.Screen><Stack.Screen name="Detail">{()=>null}</Stack.Screen><Stack.Screen name="DetailList">{()=>null}</Stack.Screen><Stack.Screen name="SearchFlow">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 const names=()=>ref.getRootState().routes.map(route=>route.name);
 const ids=()=>ref.getRootState().routes.filter(route=>route.name==='DetailList').map(route=>route.params.id);
 await act(async()=>ref.dispatch(StackActions.push('Aggregate')));await act(async()=>ref.dispatch(StackActions.push('Detail')));
 expect(detailRouteAction('detailList',names(),names().at(-1))).toBe('pop');await act(async()=>ref.goBack());
 let action=detailListRouteAction('detailList',[10],ids(),names().at(-1));expect(action).toEqual({kind:'push',id:10});await act(async()=>ref.dispatch(StackActions.push('DetailList',{id:action.id})));
 expect(detailRouteAction('detail',names(),names().at(-1))).toBe('push');await act(async()=>ref.dispatch(StackActions.push('Detail')));
 expect(detailRouteAction('search',names(),names().at(-1))).toBe('pop');await act(async()=>ref.goBack());
 expect(searchFlowAction({screen:'search',searchOrigin:'detail',top:names().at(-1),restoringParent:false,pendingId:3})).toBe('push');await act(async()=>ref.dispatch(StackActions.push('SearchFlow',{id:3})));
 expect(searchFlowAction({screen:'detail',searchOrigin:'detail',top:names().at(-1),restoringParent:true,pendingId:null})).toBe('pop');await act(async()=>ref.goBack());
 expect(names()).toEqual(['Main','Aggregate','DetailList']);expect(detailRouteAction('detail',names(),names().at(-1))).toBe('push');await act(async()=>ref.dispatch(StackActions.push('Detail')));
 expect(detailRouteAction('detailList',names(),names().at(-1))).toBe('pop');await act(async()=>ref.goBack());
 action=detailListRouteAction('detail',[],ids(),names().at(-1));expect(action.kind).toBe('pop');await act(async()=>ref.goBack());
 expect(names()).toEqual(['Main','Aggregate']);expect(detailRouteAction('detail',names(),names().at(-1))).toBe('push');
 await act(async()=>tree.unmount());
});

test('详情搜索尚未入栈时，列表返回先撤销待打开的搜索',async()=>{
 const {DetailListRouteBridge,DetailListRouteView}=require('../src/reader/detailListRouteBridge');
 const ref=createNavigationContainerRef(),bridge=new DetailListRouteBridge(),cancel=jest.fn(),back=jest.fn();let pending=true;
 bridge.publish({contents:new Map([[7,<Item label="列表"/>]]),activeId:null,beforeRemove:()=>{if(!pending)return false;pending=false;cancel();return true;},onBack:back});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="DetailList">{({navigation,route})=><DetailListRouteView navigation={navigation} bridge={bridge} id={route.params.id}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('DetailList',{id:7})));await act(async()=>ref.goBack());
 expect(cancel).toHaveBeenCalledTimes(1);expect(back).not.toHaveBeenCalled();expect(ref.getRootState().routes.at(-1).name).toBe('DetailList');
 await act(async()=>ref.goBack());expect(ref.getRootState().routes.at(-1).name).toBe('Main');
 await act(async()=>tree.unmount());
});
