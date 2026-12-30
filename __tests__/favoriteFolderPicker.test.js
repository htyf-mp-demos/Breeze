import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {FavoriteFolderPicker} from '../src/reader/FavoriteFolderPicker';
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {Pressable:c('Pressable'),Text:c('Text'),View:c('View')};});
jest.mock('@gorhom/bottom-sheet',()=>({BottomSheetTextInput:({children,...props})=>require('react').createElement('Input',props,children)}));
jest.mock('../src/ui/SelectionSheet',()=>({SelectionSheet:({children,header,footer,onClose,dark})=>require('react').createElement('Sheet',{dark},header,children,footer(onClose))}));
global.IS_REACT_ACT_ENVIRONMENT=true;
test('深色主题下目录、输入和操作使用浅色文字',async()=>{
 const store={children:()=>[],create:()=>{throw Error('名称无效');}};let tree;
 await act(async()=>{tree=TestRenderer.create(<FavoriteFolderPicker dark store={store} initial={[]} onResult={()=>{}}/>);});
 expect(tree.root.findByType('Sheet').props.dark).toBe(true);
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 expect(press('根目录').findAllByType('Text')[0].props.style.color).toBe('#e6e0e9');
 await act(async()=>press('新建收藏夹').props.onPress());expect(tree.root.findAllByType('Input').find(node=>node.props.accessibilityLabel==='收藏夹名称').props.style.color).toBe('#e6e0e9');
 await act(async()=>press('创建收藏夹').props.onPress());expect(tree.root.findByProps({accessibilityRole:'alert'}).props.style.color).toBe('#f2b8b5');
 await act(async()=>tree.unmount());
});
test('选择根目录及展开子目录，确认后返回多选结果',async()=>{
 const store={children:(_type,parent)=>parent===null?[{syncId:'a',name:'A'}]:parent==='a'?[{syncId:'b',name:'B'}]:[]},onResult=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<FavoriteFolderPicker store={store} initial={[null]} onResult={onResult}/>);});
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 expect(press('根目录').props.accessibilityState.checked).toBe(true);
 await act(async()=>press('展开A').props.onPress());await act(async()=>press('B').props.onPress());await act(async()=>press('确定').props.onPress());
 expect(onResult).toHaveBeenCalledWith([null,'b']);await act(async()=>tree.unmount());
});
test('新建目录后自动选中，取消只放弃选择',async()=>{
 let folders=[];const store={children:()=>folders,create:jest.fn((_type,_parent,name)=>{const folder={syncId:'new',name};folders=[folder];return folder;})},onResult=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<FavoriteFolderPicker store={store} initial={[]} onResult={onResult}/>);});
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 await act(async()=>press('新建收藏夹').props.onPress());await act(async()=>tree.root.findAllByType('Input').find(node=>node.props.accessibilityLabel==='收藏夹名称').props.onChangeText('新目录'));await act(async()=>press('创建收藏夹').props.onPress());
 expect(store.create).toHaveBeenCalledWith('favorite',null,'新目录');expect(press('新目录').props.accessibilityState.checked).toBe(true);
 await act(async()=>press('取消').props.onPress());expect(onResult).toHaveBeenCalledWith(null);await act(async()=>tree.unmount());
});

test('搜索隐藏根目录和新建入口，清空后同时恢复',async()=>{
 const store={children:()=>[],folders:()=>[]};let tree;
 await act(async()=>{tree=TestRenderer.create(<FavoriteFolderPicker store={store} initial={[null]} onResult={()=>{}}/>)});
 const labels=()=>tree.root.findAllByType('Pressable').map(n=>n.props.accessibilityLabel);
 const search=value=>act(async()=>tree.root.findAllByType('Input').find(n=>n.props.accessibilityLabel==='搜索文件夹').props.onChangeText(value));
 await search('不存在');expect(labels()).not.toContain('根目录');expect(labels()).not.toContain('新建收藏夹');
 await search('');expect(labels()).toEqual(expect.arrayContaining(['根目录','新建收藏夹']));
 await act(async()=>tree.unmount());
});
