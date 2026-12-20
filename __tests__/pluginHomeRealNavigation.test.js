import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {PluginHomeView} from '../src/plugin/PluginHomeView';

jest.mock('react-native',()=>{
 const React=require('react');
 const c=name=>React.forwardRef(({children,...props},ref)=>React.createElement(name,{...props,ref},children));
 return {Dimensions:{get:()=>({width:390,height:844})},ActivityIndicator:c('ActivityIndicator'),Pressable:c('Pressable'),ScrollView:c('ScrollView'),Text:c('Text'),View:c('View'),FlatList:({data,renderItem})=>React.createElement('FlatList',null,data.map((item,index)=>React.createElement(React.Fragment,{key:index},renderItem({item,index})))),useWindowDimensions:()=>({width:390,height:844})};
});
jest.mock('@htyf-mp/js-sdk',()=>({__esModule:true,default:{getMenuButtonBoundingClientRect:()=>null}}));
jest.mock('@react-native-clipboard/clipboard',()=>({__esModule:true,default:{setString:jest.fn()}}));
jest.mock('react-native-svg',()=>{const React=require('react');return {__esModule:true,default:({children,...props})=>React.createElement('Svg',props,children),Path:props=>React.createElement('Path',props)};});
jest.mock('@react-navigation/native',()=>({...require('@react-navigation/core'),...require('@react-navigation/routers'),DefaultTheme:{dark:false,colors:{primary:'blue',background:'white',card:'white',text:'black',border:'grey',notification:'red'},fonts:{}}}));
jest.mock('@react-navigation/stack',()=>{
 const React=require('react');const {View}=require('react-native');
 const {createNavigatorFactory,useNavigationBuilder}=require('@react-navigation/core');const {StackRouter}=require('@react-navigation/routers');
 function TestNavigator({children,screenOptions}){const {state,descriptors,NavigationContent}=useNavigationBuilder(StackRouter,{children,screenOptions});return <NavigationContent>{state.routes.map((route,index)=><View key={route.key} style={{display:index===state.index?'flex':'none'}}>{descriptors[route.key].render()}</View>)}</NavigationContent>;}
 return {createStackNavigator:createNavigatorFactory(TestNavigator)};
});
global.IS_REACT_ACT_ENVIRONMENT=true;

test('首页操作使用真实路由器打开多级功能页与列表，逐级返回并保留首页',async()=>{
 let mounts=0,unmounts=0;
 const plugin={call:async path=>{
  if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开功能',action:{type:'openPluginFunction',payload:{id:'feature',title:'功能页'}}}]},page:{scheme:{body:{type:'action-grid',key:'items'}},data:{items:[{title:'首页卡片',action:{type:'none'}}]}}}]}};
  if(path==='getFunctionPage')return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开分类',action:{type:'openComicList',payload:{scene:{title:'分类',filter:{fnPath:'filter'},body:{request:{fnPath:'list'}}}}}}]}};
  if(path==='filter')return {scheme:{fields:[]},data:{values:{}}};
  if(path==='list')return {data:{items:[],hasReachedMax:true}};
 }};
 function Probe(){React.useEffect(()=>{mounts++;return()=>{unmounts++;};},[]);return React.createElement('ProbeItem');}
 let tree;const ref=React.createRef();
 await act(async()=>{tree=TestRenderer.create(<PluginHomeView ref={ref} plugin={plugin} renderItem={()=>null} renderCard={()=> <Probe/>} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const press=async label=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 await press('打开功能');await press('打开分类');
 expect(mounts).toBe(1);expect(unmounts).toBe(0);
 expect(tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='筛选').props.disabled).toBe(false);
 await act(async()=>{expect(ref.current.back()).toBe(true);});
 expect(tree.root.findAllByType('Text').some(item=>item.props.children==='功能页')).toBe(true);
 await act(async()=>{expect(ref.current.back()).toBe(true);});
 expect(ref.current.back()).toBe(false);expect(unmounts).toBe(0);
 await act(async()=>tree.unmount());expect(unmounts).toBe(1);
});
