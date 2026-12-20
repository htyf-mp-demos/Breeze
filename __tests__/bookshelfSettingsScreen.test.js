import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {BookshelfSettingsScreen} from '../src/reader/BookshelfSettingsScreen';

const mockValues=new Map();
jest.mock('../src/storage/storage',()=>({breezeStorage:{getString:key=>mockValues.get(key),set:(key,value)=>mockValues.set(key,value)}}));
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {Pressable:c('Pressable'),ScrollView:c('ScrollView'),Switch:c('Switch'),Text:c('Text'),View:c('View'),StatusBar:{setBarStyle:jest.fn()}};});
jest.mock('react-native-safe-area-context',()=>({SafeAreaView:({children,...props})=>require('react').createElement('SafeAreaView',props,children)}));
jest.mock('@gorhom/bottom-sheet',()=>{const React=require('react');return {__esModule:true,default:React.forwardRef(({children},ref)=>React.createElement('BottomSheet',{ref},children))};});
jest.mock('../src/ui/InTreeOverlay',()=>({InTreeOverlay:({visible,children})=>visible?children:null}));
jest.mock('../src/ui/SheetBackdrop',()=>({SheetBackdrop:()=>null}));
jest.mock('../src/ui/useSheetDismiss',()=>({useSheetDismiss:onClose=>({sheet:{current:null},close:callback=>{callback?.();onClose();},onClosed:onClose})}));
global.IS_REACT_ACT_ENVIRONMENT=true;
beforeEach(()=>mockValues.clear());

test('选择书架首页和排序开关分别保存，重新打开时恢复',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(<BookshelfSettingsScreen onBack={()=>{}}/>);});
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 expect(press('选择书架首页').props.accessibilityValue.text).toBe('收藏');
 await act(async()=>press('选择书架首页').props.onPress());
 await act(async()=>press('历史').props.onPress());
 expect(mockValues.get('bookshelf:home')).toBe('history');
 await act(async()=>tree.root.findAllByType('Switch').find(node=>node.props.accessibilityLabel==='下载记忆排序').props.onValueChange(true));
 expect(mockValues.get('bookshelf:download:remember')).toBe('true');
 await act(async()=>tree.unmount());
 await act(async()=>{tree=TestRenderer.create(<BookshelfSettingsScreen onBack={()=>{}}/>);});
 expect(press('选择书架首页').props.accessibilityValue.text).toBe('历史');
 expect(tree.root.findAllByType('Switch').find(node=>node.props.accessibilityLabel==='下载记忆排序').props.value).toBe(true);
 await act(async()=>tree.unmount());
});
