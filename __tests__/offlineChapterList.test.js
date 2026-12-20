import React,{createRef} from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {OfflineChapterList} from '../src/reader/OfflineChapterList';
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {SectionList:({sections,renderItem,renderSectionHeader,ListHeaderComponent,...props})=>React.createElement('SectionList',{...props,sections},ListHeaderComponent,sections.map((section,i)=>React.createElement(React.Fragment,{key:i},renderSectionHeader({section}),section.data.map((item,index)=>React.createElement(React.Fragment,{key:index},renderItem({item,index,section})))))),Pressable:c('Pressable'),Text:c('Text'),View:c('View')};});
jest.mock('../src/reader/DetailOperationCards',()=>({DetailChapterRow:props=>require('react').createElement('Chapter',props)}));
global.IS_REACT_ACT_ENVIRONMENT=true;
const chapters=[{chapter:{id:'a',name:'第一话',groupTitle:''}},{chapter:{id:'b',name:'第二话',groupTitle:''}},{chapter:{id:'c',name:'第三话',groupTitle:''}}];
test('倒序显示不改变阅读器章节原始索引',async()=>{
 let tree;const onOpen=jest.fn();await act(async()=>{tree=TestRenderer.create(<OfflineChapterList chapters={chapters} dark={false} busy={false} needsRefresh={()=>false} onOpen={onOpen} onDelete={()=>{}} onDeleteSelected={()=>{}}/>);});
 expect(tree.root.findByType('SectionList').props.initialNumToRender).toBe(12);expect(tree.root.findByType('SectionList').props.windowSize).toBe(7);const button=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 await act(async()=>button('正序').props.onPress());const rows=tree.root.findAllByType('Chapter');expect(rows.map(row=>[row.props.number,row.props.title])).toEqual([[3,'第三话'],[2,'第二话'],[1,'第一话']]);await act(async()=>rows[0].props.onOpen());expect(onOpen).toHaveBeenCalledWith(2);await act(async()=>tree.unmount());
});
test('长按进入多选、全选删除以及返回取消选择',async()=>{
 let tree;const onDeleteSelected=jest.fn(),onSelectionChange=jest.fn(),ref=createRef();await act(async()=>{tree=TestRenderer.create(<OfflineChapterList ref={ref} chapters={chapters} dark busy={false} needsRefresh={()=>false} onOpen={()=>{}} onDelete={()=>{}} onDeleteSelected={onDeleteSelected} onSelectionChange={onSelectionChange}/>);});
 await act(async()=>tree.root.findAllByType('Chapter')[0].props.onLongPress());expect(tree.root.findAllByType('Chapter')[0].props.selected).toBe(true);
 expect(onSelectionChange).toHaveBeenLastCalledWith({count:1,total:3});await act(async()=>ref.current.toggleAll());expect(onSelectionChange).toHaveBeenLastCalledWith({count:3,total:3});await act(async()=>ref.current.deleteSelected());expect(onDeleteSelected).toHaveBeenCalledWith(chapters);
 let handled;await act(async()=>{handled=ref.current.back();});expect(handled).toBe(true);expect(ref.current.back()).toBe(false);await act(async()=>tree.unmount());
});

test('多组支持折叠和倒序，仍以原始章节下标打开',async()=>{
 const grouped=[{chapter:{id:'a',name:'第一话',groupTitle:'连载'}},{chapter:{id:'b',name:'第二话',groupTitle:'单行本'}},{chapter:{id:'c',name:'第三话',groupTitle:'连载'}}];let tree;const onOpen=jest.fn(),ref=createRef();
 await act(async()=>{tree=TestRenderer.create(<OfflineChapterList ref={ref} chapters={grouped} dark={false} busy={false} needsRefresh={()=>false} onOpen={onOpen} onDelete={()=>{}} onDeleteSelected={()=>{}}/>);});
 const button=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 expect(tree.root.findAllByType('Chapter').map(row=>[row.props.title,row.props.number])).toEqual([['第一话',1],['第三话',2],['第二话',1]]);
 await act(async()=>tree.root.findAllByType('Chapter')[0].props.onLongPress());
 await act(async()=>button('收起 连载 · 2 话').props.onPress());expect(tree.root.findAllByType('Chapter').map(row=>row.props.title)).toEqual(['第二话']);
 await act(async()=>button('展开 连载 · 2 话').props.onPress());expect(tree.root.findAllByType('Chapter')[0].props.selected).toBe(true);
 await act(async()=>ref.current.back());
 await act(async()=>button('正序').props.onPress());
 expect(tree.root.findAllByType('Chapter').map(row=>[row.props.title,row.props.number])).toEqual([['第三话',2],['第一话',1],['第二话',1]]);
 await act(async()=>tree.root.findAllByType('Chapter')[0].props.onOpen());expect(onOpen).toHaveBeenCalledWith(2);await act(async()=>tree.unmount());
});
