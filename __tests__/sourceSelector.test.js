import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {SourceSelector} from '../src/plugin/SourceSelector';

jest.mock('react-native',()=>{
 const React=require('react');
 const component=name=>({children,...props})=>React.createElement(name,props,children);
 return {Modal:({visible,children})=>visible?React.createElement('Modal',null,children):null,Pressable:component('Pressable'),ScrollView:component('ScrollView'),Text:component('Text'),View:component('View')};
});
global.IS_REACT_ACT_ENVIRONMENT=true;

test('点击遮罩关闭图源选择，选择图源仍触发对应回调',async()=>{
 const close=jest.fn(),select=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SourceSelector visible options={[{id:'a',name:'图源 A'}]} selected="a" onClose={close} onSelect={select}/>);});
 const presses=tree.root.findAllByType('Pressable');
 await act(async()=>presses.find(node=>node.props.accessibilityLabel==='关闭图源选择').props.onPress());
 expect(close).toHaveBeenCalledTimes(1);
 await act(async()=>presses.find(node=>node.props.accessibilityRole==='radio').props.onPress());
 expect(select).toHaveBeenCalledWith('a');
 await act(async()=>tree.unmount());
});
