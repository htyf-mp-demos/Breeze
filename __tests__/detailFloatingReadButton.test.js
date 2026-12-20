import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {DetailFloatingReadButton} from '../src/reader/DetailFloatingReadButton';
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {Pressable:c('Pressable'),Text:c('Text')};});
jest.mock('react-native-svg',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('悬浮阅读按钮遵循左右手模式、安全区和阅读状态',async()=>{
 const onPress=jest.fn(),props={dark:false,leftHand:false,hasHistory:false,disabled:false,bottomInset:34,leftInset:4,rightInset:8,onPress};let tree;
 await act(async()=>{tree=TestRenderer.create(<DetailFloatingReadButton {...props}/>);});let button=tree.root.findByType('Pressable');expect(button.props.accessibilityLabel).toBe('悬浮开始阅读');expect(button.props.style).toMatchObject({bottom:50,right:24});await act(async()=>button.props.onPress());expect(onPress).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(<DetailFloatingReadButton {...props} dark leftHand hasHistory disabled/>));button=tree.root.findByType('Pressable');expect(button.props.accessibilityLabel).toBe('悬浮继续阅读');expect(button.props.style).toMatchObject({bottom:50,left:20,backgroundColor:'#4f378b'});expect(button.props.disabled).toBe(true);await act(async()=>tree.unmount());
});
