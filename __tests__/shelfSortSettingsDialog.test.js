import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {ShelfSortSettingsDialog} from '../src/reader/ShelfSortSettingsDialog';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {Pressable:c('Pressable'),Switch:c('Switch'),Text:c('Text'),View:c('View')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('书架排序开关独立更新，关闭不修改设置',async()=>{
 const change=jest.fn(),close=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<ShelfSortSettingsDialog values={{favorite:true,history:false,download:true}} onChange={change} onClose={close}/>);});
 const switches=tree.root.findAllByType('Switch');
 expect(switches.map(item=>item.props.value)).toEqual([true,false,true]);
 await act(async()=>switches[1].props.onValueChange(true));
 expect(change).toHaveBeenCalledWith('history',true);
 await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='关闭书架设置').props.onPress());
 expect(close).toHaveBeenCalledTimes(1);expect(change).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});
