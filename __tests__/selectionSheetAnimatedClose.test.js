import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {Pressable} from 'react-native';
import {SelectionSheet} from '../src/ui/SelectionSheet';

const mockClose=jest.fn();
jest.mock('../src/ui/InTreeOverlay',()=>({InTreeOverlay:({visible,children})=>visible?children:null}));
jest.mock('@gorhom/bottom-sheet',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);const Sheet=React.forwardRef(({children,...props},ref)=>{React.useImperativeHandle(ref,()=>({close:mockClose}));return React.createElement('BottomSheet',props,children,props.footerComponent?React.createElement(props.footerComponent,{}):null);});return {__esModule:true,default:Sheet,BottomSheetFooter:c('BottomSheetFooter'),BottomSheetScrollView:c('BottomSheetScrollView')};});
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Pressable:c('Pressable')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
beforeEach(()=>mockClose.mockClear());
test('点击底部关闭时等待 Bottom Sheet 动画完成再移除',async()=>{
 const onClose=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SelectionSheet visible animatedClose onClose={onClose} closeLabel="遮罩" header="标题" footer={close=><Pressable accessibilityLabel="关闭" onPress={close}/>}>内容</SelectionSheet>);});
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='关闭').props.onPress());
 expect(mockClose).toHaveBeenCalledTimes(1);expect(onClose).not.toHaveBeenCalled();
 await act(async()=>tree.root.findByType('BottomSheet').props.onClose());expect(onClose).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});
test('遮罩请求和下滑关闭各只通知一次',async()=>{
 const onClose=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SelectionSheet visible animatedClose onClose={onClose} closeLabel="遮罩" header="标题" footer="操作">内容</SelectionSheet>);});
 await act(async()=>{tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='遮罩').props.onPress();tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='遮罩').props.onPress();});
 expect(mockClose).toHaveBeenCalledTimes(1);expect(onClose).not.toHaveBeenCalled();
 await act(async()=>{tree.root.findByType('BottomSheet').props.onClose();tree.root.findByType('BottomSheet').props.onClose();});
 expect(onClose).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());
});
