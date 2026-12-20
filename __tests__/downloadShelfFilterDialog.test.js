import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {DownloadShelfFilterDialog} from '../src/reader/DownloadShelfFilterDialog';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {Modal:c('Modal'),Pressable:c('Pressable'),ScrollView:c('ScrollView'),Text:c('Text'),View:c('View')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('筛选和排序在应用前仅为草稿，取消不提交',async()=>{
 const cancel=jest.fn(),apply=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<DownloadShelfFilterDialog sources={[{id:'a',name:'甲'},{id:'b',name:'乙'}]} initial={{sort:'dd',sources:['a','b']}} onCancel={cancel} onApply={apply}/>);});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);await act(async()=>node.props.onPress());};
 await press('观看时间(早→晚)');await press('图源 甲');await press('取消');expect(cancel).toHaveBeenCalledTimes(1);expect(apply).not.toHaveBeenCalled();
 await press('应用');expect(apply).toHaveBeenCalledWith({sort:'va',sources:['b']});await act(async()=>tree.unmount());
});
test('历史筛选只显示更新时间排序并可应用来源',async()=>{
 const apply=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<DownloadShelfFilterDialog history sources={[{id:'a',name:'甲'},{id:'b',name:'乙'}]} initial={{sort:'dd',sources:['a','b']}} onCancel={()=>{}} onApply={apply}/>);});
 const press=async label=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);await act(async()=>node.props.onPress());};
 expect(tree.root.findAllByType('Pressable').some(item=>item.props.accessibilityLabel==='观看时间(早→晚)')).toBe(false);await press('时间(早→晚)');await press('图源 甲');await press('应用');expect(apply).toHaveBeenCalledWith({sort:'da',sources:['b']});await act(async()=>tree.unmount());
});
test('目录开关联动、列数、禁止空来源与重置',async()=>{
 const apply=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<DownloadShelfFilterDialog sources={[{id:'id',name:'漫画'}]} initial={{sort:'dd',sources:['id'],mode:'tree',columns:0}} onCancel={()=>{}} onApply={apply}/>);});
 const find=label=>tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel===label);
 const click=label=>act(async()=>find(label).props.onPress());
 expect(find('隐藏文件夹及内部漫画')).toBeUndefined();
 await click('不显示文件夹');await click('隐藏文件夹及内部漫画');await click('5 列');await click('应用');
 expect(apply).toHaveBeenCalledWith({sort:'dd',mode:'root',columns:5,sources:['id']});
 await click('取消全选');expect(find('应用').props.disabled).toBe(true);
 await click('重置');expect(find('应用').props.disabled).toBe(false);
 expect(find('隐藏文件夹及内部漫画')).toBeUndefined();expect(find('自动').props.accessibilityState.checked).toBe(true);
 await act(async()=>tree.unmount());
});
