jest.mock('../src/navigation/PluginPageStack',()=>require('./helpers/mockPluginPageStack'));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {PluginScene} from '../src/plugin/PluginHomeView';
jest.mock('react-native-svg',()=>{const React=require('react');return {__esModule:true,default:({children,...props})=>React.createElement('Svg',props,children),Path:props=>React.createElement('Path',props)};});
import Clipboard from '@react-native-clipboard/clipboard';

jest.mock('react-native', () => {
 const React = require('react');
 const component = name => React.forwardRef(({children, ...props}, ref) => React.createElement(name, {...props, ref}, children));
 return {Dimensions:{get:()=>({width:390,height:844})}, useWindowDimensions:()=>({width:390,height:844}), ActivityIndicator:component('ActivityIndicator'), Modal:({visible,children})=>visible?children:null, Pressable:component('Pressable'), ScrollView:component('ScrollView'), Text:component('Text'), View:component('View'), FlatList:component('FlatList')};
});
jest.mock('@htyf-mp/js-sdk',()=>({__esModule:true,default:{getMenuButtonBoundingClientRect:()=>null,showToast:jest.fn()}}));
jest.mock('@react-native-clipboard/clipboard',()=>({__esModule:true,default:{setString:jest.fn()}}));
global.IS_REACT_ACT_ENVIRONMENT=true;

test('场景共享详情布局并保留已加载数据',async()=>{
 const plugin={call:jest.fn().mockResolvedValue({data:{items:[{id:'1',title:'漫画'}],hasReachedMax:true}})};
 const tab={id:'list',title:'列表',request:{fnPath:'list',core:{},extern:{}},filter:null};
 const renderItem=jest.fn(()=>null);let tree;
 const view=detailLayout=><PluginScene plugin={plugin} tab={tab} detailLayout={detailLayout} renderItem={renderItem} onLogin={()=>{}}/>;
 await act(async()=>{tree=TestRenderer.create(view(false));});
 expect(tree.root.findByType('FlatList').props.numColumns).toBe(3);
 await act(async()=>tree.update(view(true)));
 const list=tree.root.findByType('FlatList');expect(list.props.numColumns).toBe(1);expect(list.props.data[0].id).toBe('1');expect(plugin.call).toHaveBeenCalledTimes(1);
 await act(async()=>list.props.renderItem({item:list.props.data[0],index:0}));expect(renderItem).toHaveBeenLastCalledWith(list.props.data[0],undefined,370);
 await act(async()=>tree.unmount());
});

test('下拉刷新保留筛选并从第一页重新加载，忽略此前未完成的下一页', async () => {
 const calls=[]; let resolveMore;
 const plugin={call:(path,args)=>{
  calls.push([path,args]);
  if(path==='filter') return Promise.resolve({scheme:{fields:[{kind:'choice',key:'sort',label:'排序',options:[{label:'最新',value:'new',result:{core:{sort:'new'}}}]}]},data:{values:{sort:'new'}}});
  if(args[0].page===2) return new Promise(resolve=>{resolveMore=resolve;});
  return Promise.resolve({data:{items:[{id:'first',title:'第一页'}],hasReachedMax:false}});
 }};
 const tab={id:'list',title:'列表',request:{fnPath:'list',core:{},extern:{}},filter:{fnPath:'filter'}};
 let tree; await act(async()=>{tree=TestRenderer.create(<PluginScene plugin={plugin} tab={tab} renderItem={()=>null} onLogin={()=>{}}/>);});
 let list=tree.root.findByType('FlatList');
 await act(async()=>list.props.onScroll({nativeEvent:{contentSize:{height:1000},layoutMeasurement:{height:500},contentOffset:{y:460}}}));
 expect(calls.filter(([path])=>path==='list').map(([,args])=>args[0].page)).toEqual([1,2]);
 await act(async()=>list.props.onRefresh());
 expect(calls.filter(([path])=>path==='filter')).toHaveLength(1);
 expect(calls.filter(([path])=>path==='list').map(([,args])=>[args[0].page,args[0].sort])).toEqual([[1,'new'],[2,'new'],[1,'new']]);
 await act(async()=>resolveMore({data:{items:[{id:'stale',title:'过期结果'}],hasReachedMax:true}}));
 list=tree.root.findByType('FlatList');
 expect(list.props.data.map(item=>item.id)).toEqual(['first']);
 await act(async()=>tree.unmount());
});

test('场景列表只在可滚动且接近底部时加载下一页，失败在列表底部重试', async () => {
 let attempts=0;
 const plugin={call:async(_path,args)=>{
  if(args[0].page===2&&++attempts===1) throw Error('分页失败');
  return {data:{items:[{id:String(args[0].page),title:'漫画'}],hasReachedMax:args[0].page===2}};
 }};
 const tab={id:'list',title:'列表',request:{fnPath:'list',core:{},extern:{}},filter:null};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginScene plugin={plugin} tab={tab} renderItem={()=>null} onLogin={()=>{}}/>);});
 let list=tree.root.findByType('FlatList');
 await act(async()=>list.props.onScroll({nativeEvent:{contentSize:{height:500},layoutMeasurement:{height:500},contentOffset:{y:0}}}));
 expect(attempts).toBe(0);
 await act(async()=>list.props.onScroll({nativeEvent:{contentSize:{height:1000},layoutMeasurement:{height:500},contentOffset:{y:460}}}));
 list=tree.root.findByType('FlatList');expect(attempts).toBe(1);
 expect(tree.root.findAllByType('Text').some(item=>item.props.children==='分页失败')).toBe(false);
 let footer;await act(async()=>{footer=TestRenderer.create(list.props.ListFooterComponent);});
 expect(footer.root.findByType('Text').props.children).toBe('加载更多失败，点击重试');
 await act(async()=>footer.root.findByType('Pressable').props.onPress());
 list=tree.root.findByType('FlatList');expect(list.props.data.map(item=>item.id)).toEqual(['1','2']);
 await act(async()=>footer.update(list.props.ListFooterComponent));
 expect(footer.root.findByType('Text').props.children).toBe('没有更多了');
 await act(async()=>{footer.unmount();tree.unmount();});
});

test('筛选配置加载时显示进度，失败后重试并加载列表', async () => {
 let rejectFilter, resolveFilter; let attempts=0, listCalls=0;
 const plugin={call:(path)=>{
  if(path==='filter') {attempts++;return new Promise((resolve,reject)=>{resolveFilter=resolve;rejectFilter=reject;});}
  listCalls++;return Promise.resolve({data:{items:[],hasReachedMax:true}});
 }};
 const tab={id:'list',title:'列表',request:{fnPath:'list',core:{},extern:{}},filter:{fnPath:'filter'}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginScene plugin={plugin} tab={tab} renderItem={()=>null} onLogin={()=>{}}/>);});
 expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
 expect(tree.root.findAllByType('FlatList')).toHaveLength(0);
 await act(async()=>rejectFilter(Error('筛选加载失败')));
 expect(tree.root.findAllByType('Text').some(item=>item.props.children==='筛选加载失败')).toBe(true);
 expect(tree.root.findAllByType('FlatList')).toHaveLength(0);
 await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(text=>text.props.children==='重试')).props.onPress());
 expect(attempts).toBe(2);expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
 await act(async()=>resolveFilter({scheme:{fields:[]},data:{values:{}}}));
 expect(listCalls).toBe(1);expect(tree.root.findAllByType('FlatList')).toHaveLength(1);
 await act(async()=>tree.unmount());
});

test('首次请求显示加载、错误重试与空列表，始终可下拉刷新', async () => {
 let rejectFirst,resolveSecond,attempts=0;
 const plugin={call:()=>{attempts++;return new Promise((resolve,reject)=>{if(attempts===1)rejectFirst=reject;else resolveSecond=resolve;});}};
 const tab={id:'list',title:'列表',request:{fnPath:'list',core:{},extern:{}},filter:null};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginScene dark plugin={plugin} tab={tab} renderItem={()=>null} onLogin={()=>{}}/>);});
 let list=tree.root.findByType('FlatList'),empty;
 await act(async()=>{empty=TestRenderer.create(list.props.ListEmptyComponent);});
 expect(empty.root.findAllByType('ActivityIndicator')).toHaveLength(1);expect(typeof list.props.onRefresh).toBe('function');
 await act(async()=>rejectFirst(Error('请求失败')));
 list=tree.root.findByType('FlatList');await act(async()=>empty.update(list.props.ListEmptyComponent));
 expect(empty.root.findAllByType('Text').some(item=>item.props.children==='请求失败\n加载失败，请重试。')).toBe(true);
 expect(empty.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='复制').findByType('Text').props.style.color).toBe('#d0bcff');
 expect(empty.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='重新加载').findByType('Text').props.style.color).toBe('#e6e0e9');
 await act(async()=>empty.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='复制').props.onPress());
 expect(Clipboard.setString).toHaveBeenCalledWith('请求失败\n加载失败，请重试。');
 await act(async()=>empty.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='重新加载').props.onPress());
 expect(attempts).toBe(2);await act(async()=>resolveSecond({data:{items:[],hasReachedMax:true}}));
 list=tree.root.findByType('FlatList');await act(async()=>empty.update(list.props.ListEmptyComponent));
 expect(empty.root.findByType('Text').props.children).toBe('啥都没有');expect(typeof list.props.onRefresh).toBe('function');
 await act(async()=>{empty.unmount();tree.unmount();});
});

test('重试失败的下一页保留第一页，而不是重载整个列表', async () => {
 const pages=[];let pageTwo=0;
 const plugin={call:async(_path,args)=>{const page=args[0].page;pages.push(page);if(page===2&&++pageTwo===1)throw Error('需要登录');return {data:{items:[{id:String(page)}],hasReachedMax:page===2}};}};
 const tab={id:'list',title:'列表',request:{fnPath:'list',core:{},extern:{}},filter:null},ref=React.createRef();let tree;
 await act(async()=>{tree=TestRenderer.create(<PluginScene ref={ref} plugin={plugin} tab={tab} renderItem={()=>null} onLogin={()=>{}}/>);});
 await act(async()=>tree.root.findByType('FlatList').props.onScroll({nativeEvent:{contentSize:{height:1000},layoutMeasurement:{height:500},contentOffset:{y:460}}}));
 await act(async()=>ref.current.retryFailed());
 expect(pages).toEqual([1,2,2]);expect(tree.root.findByType('FlatList').props.data.map(item=>item.id)).toEqual(['1','2']);
 await act(async()=>tree.unmount());
});

test('标题栏筛选入口在配置就绪后打开并应用当前条件', async () => {
 const calls=[];const plugin={call:async(path,args)=>{calls.push([path,args]);if(path==='filter')return {scheme:{fields:[{kind:'choice',key:'sort',label:'排序',options:[{label:'默认',value:'default',result:{core:{sort:'default'}}},{label:'最新',value:'new',result:{core:{sort:'new'}}}]}]},data:{values:{sort:'default'}}};return {data:{items:[],hasReachedMax:true}};}};
 const tab={id:'list',title:'列表',request:{fnPath:'list',core:{},extern:{}},filter:{fnPath:'filter'}},ref=React.createRef(),ready=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<PluginScene ref={ref} filterInHeader onFilterReady={ready} plugin={plugin} tab={tab} renderItem={()=>null} onLogin={()=>{}}/>);});
 expect(ready).toHaveBeenLastCalledWith(true);
 expect(tree.root.findAllByType('Pressable').some(item=>item.findAllByType('Text').some(text=>text.props.children==='筛选'))).toBe(false);
 await act(async()=>ref.current.openFilter());
 const press=async(label)=>{const button=tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(text=>(Array.isArray(text.props.children)?text.props.children.join(''):text.props.children)===label));await act(async()=>button.props.onPress());};
 await press('最新');await press('确定');
 expect(calls.filter(([path])=>path==='list').map(([,args])=>args[0].sort)).toEqual(['default','new']);
 await act(async()=>tree.unmount());
});

test('筛选弹窗隐藏无选择的字段，展示层级名称，并可点击遮罩取消更改', async () => {
 const calls=[];const plugin={call:async(path,args)=>{calls.push([path,args]);if(path==='filter')return {scheme:{fields:[{kind:'choice',key:'fixed',label:'固定项',options:[{label:'唯一选项',value:'only'}]},{kind:'choice',key:'genre',label:'分类',options:[{label:'漫画',value:'manga',children:[{label:'冒险',value:'adventure',result:{core:{genre:'adventure'}}},{label:'喜剧',value:'comedy',result:{core:{genre:'comedy'}}}]},{label:'小说',value:'novel'}]}]},data:{values:{genre:'adventure'}}};return {data:{items:[],hasReachedMax:true}};}};
 const tab={id:'list',title:'列表',request:{fnPath:'list',core:{},extern:{}},filter:{fnPath:'filter'}},ref=React.createRef();let tree;
 await act(async()=>{tree=TestRenderer.create(<PluginScene ref={ref} filterInHeader plugin={plugin} tab={tab} renderItem={()=>null} onLogin={()=>{}}/>);});
 await act(async()=>ref.current.openFilter());
 const text=()=>tree.root.findAllByType('Text').map(item=>item.props.children);
 expect(text()).not.toContain('固定项');expect(text()).not.toContain('唯一选项');expect(text()).toContain('子分类');
 const choice=tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(label=>label.props.children==='喜剧'));
 await act(async()=>choice.props.onPress());
 await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='关闭筛选').props.onPress());
 expect(calls.filter(([path])=>path==='list')).toHaveLength(1);
 await act(async()=>ref.current.openFilter());
 expect(tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(label=>label.props.children==='冒险')).props.accessibilityState.selected).toBe(true);
 await act(async()=>tree.unmount());
});
