import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {MainNavigation} from '../src/navigation/MainNavigation';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),Animated:{Value:class{stopAnimation(){}},View:c('AnimatedView')},AccessibilityInfo:{isReduceMotionEnabled:async()=>false,addEventListener:()=>({remove(){}})}};});
jest.mock('react-native-svg',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('首页底部导航显示原版五个入口并报告所选页面',async()=>{const onSelect=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<MainNavigation selected="home" onSelect={onSelect}/>);});const tabs=tree.root.findAllByType('Pressable');expect(tabs.map(node=>node.props.accessibilityLabel)).toEqual(['首页','云收藏','书架','发现','更多']);expect(tabs[0].props.accessibilityState.selected).toBe(true);await act(async()=>tabs[2].props.onPress());expect(onSelect).toHaveBeenCalledWith('shelf');await act(async()=>tree.unmount());});
test('深色页面的底部导航使用深色背景及浅色图标',async()=>{let tree;await act(async()=>{tree=TestRenderer.create(<MainNavigation selected="discover" dark onSelect={()=>{}}/>);});expect(tree.root.findByType('View').props.style.backgroundColor).toBe('#000000');const texts=tree.root.findAllByType('Text');expect(texts[0].props.style.color).toBe('#F1F5F9');expect(texts[3].props.style.color).toBe('#68B5FF');await act(async()=>tree.unmount());});

test('隐藏首页和云收藏后点击书架、发现和更多仍发送规范标签',async()=>{
 const select=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<MainNavigation selected="discover" visible={['shelf','discover','more']} onSelect={select}/>)});
 const tabs=tree.root.findAllByType('Pressable');
 expect(tabs.map(n=>n.props.accessibilityLabel)).toEqual(['书架','发现','更多']);
 expect(tabs[1].props.accessibilityState.selected).toBe(true);
 await act(async()=>tabs.forEach(n=>n.props.onPress()));
 expect(select.mock.calls.map(args=>args[0])).toEqual(['shelf','discover','more']);
 await act(async()=>tree.unmount());
});
