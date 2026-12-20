import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {MultiSourceSelector} from '../src/plugin/MultiSourceSelector';
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),BackHandler:{addEventListener:()=>({remove:()=>{}})}};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('多图源 Bottom Sheet 保留草稿和全选操作，关闭不触发应用',async()=>{
 const onChange=jest.fn(),onClose=jest.fn(),onApply=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<MultiSourceSelector visible options={[{id:'a',name:'甲'},{id:'b',name:'乙'}]} draft={{a:true,b:false}} onChange={onChange} onClose={onClose} onApply={onApply}/>);});
 const press=label=>tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel===label).props.onPress();
 expect(tree.root.findByType('BottomSheet').props.enablePanDownToClose).toBe(true);
 await act(async()=>press('乙'));expect(onChange).toHaveBeenCalledWith({a:true,b:true});
 await act(async()=>press('全不选'));expect(onChange).toHaveBeenCalledWith({a:false,b:false});
 await act(async()=>tree.root.findByType('BottomSheet').props.onClose());expect(onClose).toHaveBeenCalledTimes(1);expect(onApply).not.toHaveBeenCalled();
 await act(async()=>tree.unmount());
});
