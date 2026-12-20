import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {MaskedKeywordsDialog} from '../src/plugin/MaskedKeywordsDialog';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {Pressable:c('Pressable'),Text:c('Text'),View:c('View')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('添加、删除屏蔽词并关闭面板',async()=>{const add=jest.fn(),remove=jest.fn(),close=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<MaskedKeywordsDialog words={['已有']} onAdd={add} onRemove={remove} onClose={close}/>);});const press=async label=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);await act(async()=>node.props.onPress());};await act(async()=>tree.root.findByType('BottomSheetTextInput').props.onChangeText('新词'));await press('添加屏蔽词');expect(add).toHaveBeenCalledWith('新词');expect(tree.root.findByType('BottomSheetTextInput').props.value).toBe('');await press('删除屏蔽词 已有');expect(remove).toHaveBeenCalledWith('已有');await press('完成');expect(close).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());});
