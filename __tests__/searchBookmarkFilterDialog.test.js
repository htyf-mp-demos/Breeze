import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {SearchBookmarkFilterDialog} from '../src/plugin/SearchBookmarkFilterDialog';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {Modal:c('Modal'),Pressable:c('Pressable'),ScrollView:c('ScrollView'),Text:c('Text'),View:c('View')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('筛选以草稿编辑，取消不提交，应用时提交排序、来源与查找页数',async()=>{
 const cancel=jest.fn(),apply=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SearchBookmarkFilterDialog sources={[{id:'a',name:'甲'},{id:'b',name:'乙'}]} initial={{sources:[],ascending:false,probePages:3}} onCancel={cancel} onApply={apply}/>);});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);await act(async()=>node.props.onPress());};
 await press('最早在前');await press('图源 甲');await press('找回 5 页');await press('取消');
 expect(cancel).toHaveBeenCalledTimes(1);expect(apply).not.toHaveBeenCalled();
 await press('应用');expect(apply).toHaveBeenCalledWith({sources:['a'],ascending:true,probePages:5});
 await act(async()=>tree.unmount());
});
