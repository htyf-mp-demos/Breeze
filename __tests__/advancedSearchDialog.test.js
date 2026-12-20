import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {AdvancedSearchDialog} from '../src/plugin/AdvancedSearchDialog';

jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {Modal:c('Modal'),Pressable:c('Pressable'),ScrollView:c('ScrollView'),Switch:c('Switch'),Text:c('Text'),TextInput:c('TextInput'),View:c('View')};});
global.IS_REACT_ACT_ENVIRONMENT=true;

test('高级搜索多选列表的取消和应用独立于外层对话框',async()=>{
 const onApply=jest.fn(),onCancel=jest.fn();
 const scheme={title:'高级搜索',values:{tags:['a']},fields:[{key:'empty',label:'空选项',kind:'multiChoice',options:[]},{key:'tags',label:'标签',kind:'multiChoice',options:[{label:'冒险',value:'a'},{label:'科幻',value:'b'}]}]};
 let tree;await act(async()=>{tree=TestRenderer.create(<AdvancedSearchDialog scheme={scheme} extern={{other:1}} onApply={onApply} onCancel={onCancel}/>);});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 expect(tree.root.findAllByType('Text').some(item=>item.props.children==='高级搜索选项')).toBe(true);expect(tree.root.findAllByType('Text').some(item=>item.props.children==='空选项')).toBe(false);
 const checked=label=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityRole==='checkbox'&&item.findAllByType('Text').some(text=>text.props.children===label)).props.accessibilityState.checked;
 await press('选择标签');expect(checked('冒险')).toBe(true);await press('科幻');await press('取消');
 expect(tree.root.findAllByType('Text').some(item=>item.props.children==='已选择 1 项')).toBe(true);
 await press('选择标签');expect(checked('科幻')).toBe(false);await press('科幻');await press('应用');
 expect(tree.root.findAllByType('Text').some(item=>item.props.children==='已选择 2 项')).toBe(true);expect(onApply).not.toHaveBeenCalled();
 await press('应用');expect(onApply).toHaveBeenCalledWith({other:1,empty:[],tags:['a','b']});expect(onCancel).not.toHaveBeenCalled();
 await act(async()=>tree.unmount());
});
