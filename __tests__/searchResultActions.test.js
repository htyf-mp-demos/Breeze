import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {SearchResultActions} from '../src/plugin/SearchResultActions';
jest.mock('react-native-svg',()=>({__esModule:true,default:'Svg',Path:'Path'}));
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {Animated:{View:'AnimatedView',Value:class{interpolate(){return 0;}},timing:()=>({start(){},stop(){}})},ScrollView:c('ScrollView'),Modal:({visible,children,...props})=>visible?React.createElement('Modal',props,children):null,Pressable:c('Pressable'),Text:c('Text'),TextInput:c('TextInput'),View:c('View')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('左手优化切换菜单和展开项的对齐方向',async()=>{
 let tree;const props={page:1,disabled:false,onTop:()=>{},onJump:()=>{}};
 await act(async()=>{tree=TestRenderer.create(<SearchResultActions {...props}/>);});
 const menu=()=>tree.root.findAllByType('View').find(item=>item.props.pointerEvents==='box-none');
 expect(menu().props.style).toMatchObject({right:16,alignItems:'flex-end'});
 await act(async()=>tree.update(<SearchResultActions {...props} leftHand/>));
 expect(menu().props.style).toMatchObject({left:16,alignItems:'flex-start'});
 expect(menu().props.style.right).toBeUndefined();
 await act(async()=>tree.unmount());
});
test('结果菜单支持返回顶部、取消跳页及确认指定页',async()=>{
 const onTop=jest.fn(),onJump=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SearchResultActions page={3} disabled={false} onTop={onTop} onJump={onJump}/>);});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 await press('结果菜单');await press('返回顶部');expect(onTop).toHaveBeenCalledTimes(1);
 await press('结果菜单');await press('跳转页码');expect(tree.root.findByType('BottomSheetTextInput').props.value).toBe('3');await press('取消');expect(onJump).not.toHaveBeenCalled();
 await press('结果菜单');await press('跳转页码');await act(async()=>tree.root.findByType('BottomSheetTextInput').props.onChangeText('12'));await press('确定');expect(onJump).toHaveBeenCalledWith(12);
 await act(async()=>tree.unmount());
});
test('结果菜单可进入书签选择模式',async()=>{
 const onBookmark=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SearchResultActions page={1} disabled={false} onTop={()=>{}} onJump={()=>{}} onBookmark={onBookmark}/>);});
 const button=label=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);
 await act(async()=>button('结果菜单').props.onPress());
 await act(async()=>button('添加搜索书签').props.onPress());
 expect(onBookmark).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});
test('跳页弹窗自动聚焦，空页码确认只关闭弹窗',async()=>{
 let tree;const onJump=jest.fn();
 await act(async()=>{tree=TestRenderer.create(<SearchResultActions page={2} disabled={false} onTop={()=>{}} onJump={onJump}/>);});
 const button=label=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));
 await act(async()=>button('结果菜单').props.onPress());await act(async()=>button('跳转页码').props.onPress());
 expect(tree.root.findByType('BottomSheetTextInput').props.autoFocus).toBe(true);
 await act(async()=>tree.root.findByType('BottomSheetTextInput').props.onChangeText(''));
 await act(async()=>button('确定').props.onPress());
 expect(onJump).not.toHaveBeenCalled();expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(0);
 await act(async()=>tree.unmount());
});
test('点击遮罩取消跳页',async()=>{
 let tree;const onJump=jest.fn();
 await act(async()=>{tree=TestRenderer.create(<SearchResultActions page={2} disabled={false} onTop={()=>{}} onJump={onJump}/>);});
 const button=label=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);
 await act(async()=>button('结果菜单').props.onPress());await act(async()=>button('跳转页码').props.onPress());
 await act(async()=>button('关闭跳页弹窗').props.onPress());
 expect(onJump).not.toHaveBeenCalled();expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(0);
 await act(async()=>tree.unmount());
});

test('订阅操作由外观偏好控制，英文状态随订阅切换',async()=>{
 const onSubscribe=jest.fn();let tree;
 const render=props=><SearchResultActions page={1} dark english onTop={()=>{}} onJump={()=>{}} {...props}/>;
 await act(async()=>{tree=TestRenderer.create(render({}));});
 const button=label=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);
 act(()=>button('Results menu').props.onPress());
 expect(button('Subscribe to this search')).toBeUndefined();
 act(()=>tree.update(render({onSubscribe})));
 act(()=>button('Subscribe to this search').props.onPress());expect(onSubscribe).toHaveBeenCalledTimes(1);
 act(()=>tree.update(render({onSubscribe,subscribed:true})));
 act(()=>button('Results menu').props.onPress());expect(button('Unsubscribe')).toBeTruthy();
 act(()=>tree.unmount());
});
