import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {AggregateSearchView} from '../src/plugin/AggregateSearchView';
import {searchAggregateSource} from '../src/plugin/aggregateSearch';

jest.mock('react-native',()=>{
 const React=require('react');
 const component=name=>({children,...props})=>React.createElement(name,props,children);
 return {ActivityIndicator:component('ActivityIndicator'),Modal:({visible,children,...props})=>visible?React.createElement('Modal',props,children):null,Pressable:component('Pressable'),ScrollView:component('ScrollView'),Text:component('Text'),View:component('View')};
});
jest.mock('../src/plugin/aggregateSearch',()=>({searchAggregateSource:jest.fn(async()=>[])}));
global.IS_REACT_ACT_ENVIRONMENT=true;

test('取消图源选择不触发搜索，应用后仅搜索勾选图源',async()=>{
 const sources=[{id:'a',name:'甲'},{id:'b',name:'乙'}],onSelection=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<AggregateSearchView sources={sources} keyword="猫" extern={{}} maskedKeywords={[]} initialSelected={null} onSelection={onSelection} open={jest.fn()} onSource={jest.fn()} onEditSearch={jest.fn()} renderItems={()=>null}/>);});
 expect(searchAggregateSource).toHaveBeenCalledTimes(2);
 const click=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));expect(node).toBeTruthy();await act(async()=>node.props.onPress());};
 await click('选择搜索图源');await click('乙');await click('取消');
 expect(searchAggregateSource).toHaveBeenCalledTimes(2);expect(onSelection).not.toHaveBeenCalled();
 await click('选择搜索图源');await click('全不选');await click('甲');await click('应用');
 expect(onSelection).toHaveBeenLastCalledWith({a:true,b:false});expect(searchAggregateSource).toHaveBeenCalledTimes(3);expect(searchAggregateSource.mock.calls[2][0].id).toBe('a');
 await act(async()=>tree.unmount());
});
