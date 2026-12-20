import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BaseNavigationContainer,createNavigationContainerRef,createNavigatorFactory,useNavigationBuilder} from '@react-navigation/core';
import {StackActions,StackRouter} from '@react-navigation/routers';
import {DiscoverFunctionRouteBridge,DiscoverFunctionRouteView} from '../src/navigation/discoverFunctionRouteBridge';

global.IS_REACT_ACT_ENVIRONMENT=true;
function StackView({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
const Stack=createNavigatorFactory(StackView)();
const theme={dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}};
test('同类功能页逐级入栈，返回仅移除子页并保留父页状态',async()=>{
 const nav=createNavigationContainerRef(),bridge=new DiscoverFunctionRouteBridge(),removed=[],mounts=[],unmounts=[];
 function Probe({id}){const [value,setValue]=React.useState(0);React.useEffect(()=>{mounts.push(id);return()=>unmounts.push(id);},[]);return <probe id={id} value={value} change={()=>setValue(value+1)}/>;}
 const entries=new Map([[1,<Probe id={1}/>],[2,<Probe id={2}/>]]);
 const publish=()=>bridge.publish({contents:new Map(entries),onRemove:id=>{removed.push(id);entries.delete(id);publish();}});
 function Page({navigation,route}){return <DiscoverFunctionRouteView bridge={bridge} navigation={navigation} id={route.params.id}/>;}
 let tree;await act(async()=>{publish();tree=TestRenderer.create(<BaseNavigationContainer ref={nav} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="DiscoverFunction" component={Page}/></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>nav.dispatch(StackActions.push('DiscoverFunction',{id:1})));
 await act(async()=>tree.root.findByType('probe').props.change());
 await act(async()=>nav.dispatch(StackActions.push('DiscoverFunction',{id:2})));
 expect(mounts).toEqual([1,2]);expect(unmounts).toEqual([]);
 await act(async()=>nav.goBack());expect(removed).toEqual([2]);expect(unmounts).toEqual([2]);expect(tree.root.findByType('probe').props.value).toBe(1);
 await act(async()=>nav.goBack());expect(removed).toEqual([2,1]);expect(unmounts).toEqual([2,1]);
 await act(async()=>tree.unmount());
});
