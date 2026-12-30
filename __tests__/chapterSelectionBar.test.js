import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {ChapterSelectionBar} from '../src/reader/ChapterSelectionBar';
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {Animated:{View:c('AnimatedView'),Value:class {interpolate(){return 0;}},timing:()=>({start:()=>{},stop:()=>{}})},Easing:{out:()=>()=>{},cubic:()=>{}},Pressable:c('Pressable'),ScrollView:c('ScrollView'),Text:c('Text'),View:c('View')};});
jest.mock('react-native-svg',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('悬浮栏根据选择数和状态提供可访问操作',async()=>{
 const onCancel=jest.fn(),onToggleAll=jest.fn(),onDownload=jest.fn(),onDelete=jest.fn();let tree;
 const props={visible:true,dark:false,count:2,total:3,busy:false,onCancel,onToggleAll,onDownload,onDelete,canDownload:false,canDelete:true,bottomInset:34};
 await act(async()=>{tree=TestRenderer.create(<ChapterSelectionBar {...props}/>);});const button=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 expect(tree.root.findByType('AnimatedView').props.pointerEvents).toBe('box-none');expect(tree.root.findByType('AnimatedView').props.style.bottom).toBe(42);expect(button('下载已选').props.disabled).toBe(true);expect(button('删除已选下载').props.disabled).toBe(false);
 await act(async()=>button('全选').props.onPress());await act(async()=>button('删除已选下载').props.onPress());expect(onToggleAll).toHaveBeenCalledTimes(1);expect(onDelete).toHaveBeenCalledTimes(1);
 expect(button('取消下载')).toBeUndefined();
 const cancelTasks=jest.fn();
 await act(async()=>tree.update(<ChapterSelectionBar {...props} onCancelDownloads={cancelTasks}/>));
 await act(async()=>button('取消下载').props.onPress());
 expect(cancelTasks).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(<ChapterSelectionBar {...props} visible={false} count={3}/>));expect(tree.root.findByType('AnimatedView').props.pointerEvents).toBe('none');expect(button('取消全选')).toBeTruthy();await act(async()=>tree.unmount());
});
