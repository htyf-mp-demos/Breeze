import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {SearchResultEmpty,SearchResultFooter} from '../src/plugin/SearchResultStatus';

jest.mock('react-native',()=>{
 const React=require('react');const component=name=>({children,...props})=>React.createElement(name,props,children);
 return {ActivityIndicator:component('ActivityIndicator'),Pressable:component('Pressable'),Text:component('Text'),View:component('View')};
});
global.IS_REACT_ACT_ENVIRONMENT=true;

test('搜索首次加载、失败重试和末页空结果分别显示',async()=>{
 const retry=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SearchResultEmpty pending failed={false} error="" hasReachedMax={false} onRetry={retry}/>);});
 expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
 await act(async()=>tree.update(<SearchResultEmpty pending={false} failed error="网络失败" hasReachedMax={false} onRetry={retry}/>));
 expect(tree.root.findAllByType('Text').map(x=>x.props.children)).toContain('网络失败');
 await act(async()=>tree.root.findByType('Pressable').props.onPress());expect(retry).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(<SearchResultEmpty pending={false} failed={false} error="" hasReachedMax onRetry={retry}/>));
 expect(tree.root.findByType('Text').props.children).toBe('啥都没有');
 await act(async()=>tree.unmount());
});

test('分页页尾区分加载中、失败重试和末页',async()=>{
 const more=jest.fn();let tree;const base={hasItems:true,hasReachedMax:false,pending:false,failed:false,bookmarkPicking:false,onMore:more};
 await act(async()=>{tree=TestRenderer.create(<SearchResultFooter {...base} pending/>);});expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
 await act(async()=>tree.update(<SearchResultFooter {...base} failed/>));expect(tree.root.findByType('Text').props.children).toBe('加载更多失败，点击重试');
 await act(async()=>tree.root.findByType('Pressable').props.onPress());expect(more).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(<SearchResultFooter {...base} hasReachedMax/>));expect(tree.root.findByType('Text').props.children).toBe('没有更多了');
 await act(async()=>tree.unmount());
});
