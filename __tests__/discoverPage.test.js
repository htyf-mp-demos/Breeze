import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {DiscoverPage} from '../src/plugin/DiscoverPage';
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),ScrollView:c('ScrollView'),Pressable:c('Pressable'),Switch:c('Switch'),Image:c('Image'),RefreshControl:c('RefreshControl'),ActivityIndicator:c('ActivityIndicator')};});
jest.mock('react-native-svg',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('发现页显示插件商店和已安装插件，并触发真实入口',async()=>{
 const onStore=jest.fn(),onManage=jest.fn(),onToggle=jest.fn(),onSearch=jest.fn(),onPluginSearch=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<DiscoverPage plugins={[{id:'test',name:'测试图源',enabled:true}]} onStore={onStore} onManage={onManage} onToggle={onToggle} onSearch={onSearch} onPluginSearch={onPluginSearch}/>);});
 expect(tree.root.findAllByType('Text').some(node=>node.props.children==='测试图源')).toBe(true);
 const buttons=tree.root.findAllByType('Pressable');
 await act(async()=>buttons.find(node=>node.props.accessibilityLabel==='插件商店').props.onPress());expect(onStore).toHaveBeenCalledTimes(1);
 await act(async()=>buttons.find(node=>node.props.accessibilityLabel==='搜索测试图源').props.onPress());expect(onPluginSearch).toHaveBeenCalledWith('test');
 await act(async()=>buttons.find(node=>node.props.accessibilityLabel==='管理测试图源').props.onPress());expect(onManage).toHaveBeenCalledWith('test');
 expect(tree.root.findByType('Switch').props.trackColor.true).toBe('#6750a4');
 await act(async()=>tree.root.findByType('Switch').props.onValueChange(false));expect(onToggle).toHaveBeenCalledWith('test',false);
 await act(async()=>tree.unmount());
});
test('无已安装插件时显示空状态',async()=>{
 const noop=()=>{};let tree;await act(async()=>{tree=TestRenderer.create(<DiscoverPage plugins={[]} onStore={noop} onManage={noop} onToggle={noop} onSearch={noop}/>);});
 expect(tree.root.findAllByType('Text').some(node=>node.props.children==='暂无可用插件，去插件商店安装一个吧~')).toBe(true);await act(async()=>tree.unmount());
});
test('停用的插件不允许触发单源搜索',async()=>{
 const noop=()=>{};let tree;await act(async()=>{tree=TestRenderer.create(<DiscoverPage plugins={[{id:'off',name:'停用源',enabled:false}]} onStore={noop} onManage={noop} onToggle={noop} onSearch={noop}/>);});
 expect(tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='搜索停用源').props.disabled).toBe(true);await act(async()=>tree.unmount());
});
test('左手模式将搜索悬浮按钮放在左侧，卡片操作不额外撑开间距',async()=>{
 const noop=()=>{};let tree;await act(async()=>{tree=TestRenderer.create(<DiscoverPage leftHand plugins={[{id:'test',name:'测试',enabled:true}]} onStore={noop} onManage={noop} onToggle={noop} onSearch={noop}/>);});
 const search=tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='搜索漫画');expect(search.props.style.left).toBe(16);expect(search.props.style.right).toBeUndefined();
 expect(tree.root.findByProps({testID:'plugin-card-actions'}).props.style.gap).toBe(0);await act(async()=>tree.unmount());
});
test('插件信息加载完成后显示图标，更新脚本时不显示旧图标',async()=>{
 const noop=()=>{},pending=[];const inspect=jest.fn(()=>new Promise(resolve=>pending.push(resolve)));let tree;
 const page=bundle=><DiscoverPage plugins={[{id:'test',name:'测试',enabled:true,bundle}]} inspect={inspect} onStore={noop} onManage={noop} onToggle={noop} onSearch={noop}/>;
 await act(async()=>{tree=TestRenderer.create(page('old'));});
 await act(async()=>{tree.update(page('new'));});
 await act(async()=>pending[0]({iconUrl:'https://example.com/old.png'}));
 expect(tree.root.findAllByType('Image')).toHaveLength(0);
 await act(async()=>pending[1]({data:{iconUrl:'https://example.com/new.png'}}));
 expect(tree.root.findByType('Image').props.source.uri).toBe('https://example.com/new.png');
 await act(async()=>tree.root.findByType('Image').props.onError());
 expect(tree.root.findAllByType('Image')).toHaveLength(0);
 await act(async()=>tree.root.findByType('ScrollView').props.refreshControl.props.onRefresh());
 await act(async()=>pending[2]({data:{iconUrl:'https://example.com/new.png'}}));
 expect(tree.root.findByType('Image').props.source.uri).toBe('https://example.com/new.png');
 await act(async()=>tree.unmount());
});
test('图源信息失败时显示重试，下拉刷新等待全部图源完成',async()=>{
 const noop=()=>{},pending=[];const inspect=jest.fn(()=>new Promise((resolve,reject)=>pending.push({resolve,reject})));let tree;
 await act(async()=>{tree=TestRenderer.create(<DiscoverPage plugins={[{id:'a',name:'甲',enabled:true,bundle:'a'},{id:'b',name:'乙',enabled:true,bundle:'b'}]} inspect={inspect} onStore={noop} onManage={noop} onToggle={noop} onSearch={noop}/>);});
 await act(async()=>{pending[0].reject(Error('无法读取'));pending[1].resolve({name:'乙'});});
 expect(tree.root.findAllByType('Text').some(node=>String(node.props.children).includes('无法读取'))).toBe(true);
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='重试甲').props.onPress());
 await act(async()=>pending[2].resolve({name:'甲'}));
 expect(tree.root.findAllByType('Pressable').some(node=>node.props.accessibilityLabel==='重试甲')).toBe(false);
 await act(async()=>tree.root.findByType('ScrollView').props.refreshControl.props.onRefresh());
 expect(tree.root.findByType('ScrollView').props.refreshControl.props.refreshing).toBe(true);
 await act(async()=>pending[3].resolve({name:'甲'}));expect(tree.root.findByType('ScrollView').props.refreshControl.props.refreshing).toBe(true);
 await act(async()=>pending[4].resolve({name:'乙'}));expect(tree.root.findByType('ScrollView').props.refreshControl.props.refreshing).toBe(false);
 await act(async()=>tree.unmount());
});
test('下拉刷新时忽略旧请求，移除等待中的图源可结束刷新',async()=>{
 const noop=()=>{},pending=[];const inspect=jest.fn(()=>new Promise(resolve=>pending.push(resolve)));let tree;
 const page=plugins=><DiscoverPage plugins={plugins} inspect={inspect} onStore={noop} onManage={noop} onToggle={noop} onSearch={noop}/>;
 const item={id:'a',name:'甲',enabled:true,bundle:'a'};
 await act(async()=>{tree=TestRenderer.create(page([item]));});
 await act(async()=>tree.root.findByType('ScrollView').props.refreshControl.props.onRefresh());
 await act(async()=>pending[0]({iconUrl:'https://example.com/old.png'}));
 expect(tree.root.findByType('ScrollView').props.refreshControl.props.refreshing).toBe(true);
 expect(tree.root.findAllByType('Image')).toHaveLength(0);
 await act(async()=>tree.update(page([])));
 expect(tree.root.findByType('ScrollView').props.refreshControl.props.refreshing).toBe(false);
 await act(async()=>pending[1]({iconUrl:'https://example.com/new.png'}));
 expect(tree.root.findAllByType('Image')).toHaveLength(0);
 await act(async()=>tree.unmount());
});
test('图源信息超时可重试，迟到的旧结果不覆盖新结果',async()=>{
 jest.useFakeTimers();const noop=()=>{},pending=[];const inspect=jest.fn(()=>new Promise(resolve=>pending.push(resolve)));let tree;
 try{
  await act(async()=>{tree=TestRenderer.create(<DiscoverPage plugins={[{id:'a',name:'甲',enabled:true,bundle:'a'}]} inspect={inspect} onStore={noop} onManage={noop} onToggle={noop} onSearch={noop}/>);});
  await act(async()=>jest.advanceTimersByTime(5000));
  expect(tree.root.findAllByType('Text').some(node=>String(node.props.children).includes('加载超时'))).toBe(true);
  await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='重试甲').props.onPress());
  await act(async()=>pending[1]({iconUrl:'https://example.com/new.png'}));
  await act(async()=>pending[0]({iconUrl:'https://example.com/old.png'}));
  expect(tree.root.findByType('Image').props.source.uri).toBe('https://example.com/new.png');
 }finally{if(tree)await act(async()=>tree.unmount());jest.useRealTimers();}
});
test('展示图源功能按钮并附加来源，停用时隐藏',async()=>{
 const noop=()=>{},onFunction=jest.fn(),inspect=jest.fn().mockResolvedValue({data:{functions:[{id:'info',title:'功能页'},{title:'网页',action:{type:'openWeb',payload:{url:'https://example.com'}}},{title:'无动作'}]}});let tree;
 const page=enabled=><DiscoverPage plugins={[{id:'one',name:'甲',enabled,bundle:'bundle'}]} inspect={inspect} onFunction={onFunction} onStore={noop} onManage={noop} onToggle={noop} onSearch={noop}/>;
 await act(async()=>{tree=TestRenderer.create(page(true));});
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 await act(async()=>press('功能页').props.onPress());expect(onFunction).toHaveBeenCalledWith('one',{type:'openPluginFunction',payload:{id:'info',title:'功能页',presentation:'page',source:'one'}});
 await act(async()=>press('网页').props.onPress());expect(onFunction).toHaveBeenCalledWith('one',{type:'openWeb',payload:{url:'https://example.com'}});
 expect(press('无动作').props.disabled).toBe(true);
 await act(async()=>tree.update(page(false)));expect(press('功能页')).toBeUndefined();
 await act(async()=>tree.unmount());
});
