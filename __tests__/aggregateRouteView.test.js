import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BaseNavigationContainer,createNavigationContainerRef,createNavigatorFactory,useIsFocused,useNavigationBuilder} from '@react-navigation/core';
import {StackActions,StackRouter} from '@react-navigation/routers';
import {AggregateSearchView} from '../src/plugin/AggregateSearchView';
import {searchAggregateSource} from '../src/plugin/aggregateSearch';
import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';
import {ManagedRouteView} from '../src/navigation/ManagedRouteView';
import {FocusedRouteContent} from '../src/navigation/FocusedRouteContent';

jest.mock('@react-navigation/native',()=>({...require('@react-navigation/core'),...require('@react-navigation/routers')}));
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {ActivityIndicator:c('ActivityIndicator'),Pressable:c('Pressable'),ScrollView:c('ScrollView'),Text:c('Text'),View:c('View')};});
jest.mock('../src/plugin/aggregateSearch',()=>({searchAggregateSource:jest.fn(async()=>[])}));
global.IS_REACT_ACT_ENVIRONMENT=true;
function TestNavigator({children}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children});return <NavigationContent>{state.routes.map(route=><React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>)}</NavigationContent>;}
const Stack=createNavigatorFactory(TestNavigator)();
const theme={dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}};

test('离开单图源结果后保留聚合搜索的筛选及已加载结果',async()=>{
 const ref=createNavigationContainerRef(),bridge=new ReaderRouteBridge(),source={id:'a',name:'甲'},onSource=jest.fn();
 bridge.publish({active:true,onBack:()=>{},content:<AggregateSearchView sources={[source]} keyword="猫" extern={{}} maskedKeywords={[]} initialSelected={null} onSelection={()=>{}} open={jest.fn()} onSource={onSource} onEditSearch={()=>{}} renderItems={()=>null}/>});
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="Aggregate">{({navigation})=><ManagedRouteView navigation={navigation} bridge={bridge}/>}</Stack.Screen><Stack.Screen name="AggregateResult">{()=>null}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('Aggregate')));
 expect(searchAggregateSource).toHaveBeenCalledTimes(1);
 const only=()=>tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(text=>text.props.children==='仅显示有结果'));
 await act(async()=>only().props.onPress());expect(only().props.accessibilityState.checked).toBe(false);
 const section=tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(text=>text.props.children==='甲'));
 await act(async()=>section.props.onPress());expect(onSource).toHaveBeenCalledWith(source);
 await act(async()=>ref.dispatch(StackActions.push('AggregateResult')));await act(async()=>ref.goBack());
 expect(only().props.accessibilityState.checked).toBe(false);expect(searchAggregateSource).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});

test('单图源结果在已有搜索路由上方仍显示，嵌套搜索只挂载当前焦点内容',async()=>{
 const ref=createNavigationContainerRef(),result=new ReaderRouteBridge(),search=new ReaderRouteBridge();
 result.publish({active:true,onBack:()=>{},content:<FocusedRouteContent><searchBody owner="result"/></FocusedRouteContent>});
 search.publish({active:true,onBack:()=>{},content:<searchBody owner="search"/>});
 function Search({navigation}){return <ManagedRouteView bridge={search} navigation={navigation} focused={useIsFocused()}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<BaseNavigationContainer ref={ref} theme={theme}><Stack.Navigator><Stack.Screen name="Main">{()=>null}</Stack.Screen><Stack.Screen name="SearchFlow" component={Search}/><Stack.Screen name="Aggregate">{()=>null}</Stack.Screen><Stack.Screen name="AggregateResult">{({navigation})=><ManagedRouteView bridge={result} navigation={navigation}/>}</Stack.Screen></Stack.Navigator></BaseNavigationContainer>);});
 await act(async()=>ref.dispatch(StackActions.push('SearchFlow')));await act(async()=>ref.dispatch(StackActions.push('Aggregate')));await act(async()=>ref.dispatch(StackActions.push('AggregateResult')));
 expect(tree.root.findAllByType('searchBody').map(item=>item.props.owner)).toEqual(['result']);
 await act(async()=>ref.dispatch(StackActions.push('SearchFlow')));expect(tree.root.findAllByType('searchBody').map(item=>item.props.owner)).toEqual(['search']);
 await act(async()=>ref.goBack());expect(tree.root.findAllByType('searchBody').map(item=>item.props.owner)).toEqual(['result']);
 await act(async()=>tree.unmount());
});
