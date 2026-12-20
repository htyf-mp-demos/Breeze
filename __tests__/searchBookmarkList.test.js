import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {SearchBookmarkList} from '../src/plugin/SearchBookmarkList';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {FlatList:({data,renderItem,ListEmptyComponent,...props})=>React.createElement('FlatList',props,data.length?data.map(item=>renderItem({item})):ListEmptyComponent),Pressable:c('Pressable'),Text:c('Text'),View:c('View')};});
jest.mock('react-native-svg',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('书签行显示图源、关键词和创建时间，点击与删除各自触发',async()=>{
 const item={uniqueKey:'key',source:'src',keyword:'关键词',anchorComicId:'id',anchorTitle:'标题',anchorCover:{},anchorPage:2,anchorIndex:0,extern:{},createdAt:new Date(2025,0,2,3,4,5).getTime(),updatedAt:0},open=jest.fn(),remove=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SearchBookmarkList items={[item]} filtered sourceName={()=> '图源名'} cover={()=>null} onOpen={open} onRemove={remove}/>);});
 const strings=tree.root.findAllByType('Text').map(node=>node.props.children);
 expect(strings).toEqual(expect.arrayContaining(['关键词','标题','2025-01-02 03:04:05']));expect(strings.some(value=>String(value).includes('图源名'))).toBe(true);
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='标题').props.onPress());
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='删除书签').props.onPress());
 expect(open).toHaveBeenCalledWith(item);expect(remove).toHaveBeenCalledWith(item);await act(async()=>tree.unmount());
});
test('区分无书签和筛选无结果',async()=>{let tree;await act(async()=>{tree=TestRenderer.create(<SearchBookmarkList items={[]} filtered={false} sourceName={()=>''} cover={()=>null} onOpen={()=>{}} onRemove={()=>{}}/>);});expect(tree.root.findAllByType('Text').map(n=>n.props.children)).toContain('去搜索结果页点右下角按钮添加一个吧');await act(async()=>tree.update(<SearchBookmarkList items={[]} filtered sourceName={()=>''} cover={()=>null} onOpen={()=>{}} onRemove={()=>{}}/>));expect(tree.root.findAllByType('Text').map(n=>n.props.children)).toContain('换个筛选条件试试，或去搜索结果页添加');await act(async()=>tree.unmount());});
