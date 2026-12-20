import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {ReaderSettingsSheet} from '../src/reader/ReaderControls';
let mockActiveScrollable='';
jest.mock('../src/ui/InTreeOverlay',()=>({InTreeOverlay:({visible,children})=>visible?children:null}));
jest.mock('@gorhom/bottom-sheet',()=>{const React=require('react');const c=(name,kind)=>({children,...props})=>{React.useEffect(()=>{if(kind)mockActiveScrollable=kind;},[]);return React.createElement(name,props,children);};return {__esModule:true,default:c('BottomSheet'),BottomSheetView:c('BottomSheetView','view'),BottomSheetScrollView:c('BottomSheetScrollView','scroll')};});
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),Switch:c('Switch'),useWindowDimensions:()=>({width:390,height:844})};});
jest.mock('react-native-svg',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('阅读设置的可滚动内容是底部弹窗最终注册的滚动区域',async()=>{let tree;mockActiveScrollable='';await act(async()=>{tree=TestRenderer.create(<ReaderSettingsSheet visible onClose={()=>{}} tab="read" onTabChange={()=>{}}><React.Fragment>末尾选项</React.Fragment></ReaderSettingsSheet>);});expect(mockActiveScrollable).toBe('scroll');expect(tree.root.findByType('BottomSheet').props.enableContentPanningGesture).toBe(false);expect(tree.root.findByType('BottomSheet').props.enablePanDownToClose).toBe(true);await act(async()=>tree.unmount());});

test('阅读设置根据容器和标签高度限制滚动区',async()=>{let tree;await act(async()=>{tree=TestRenderer.create(<ReaderSettingsSheet visible onClose={()=>{}} tab="read" onTabChange={()=>{}}>内容</ReaderSettingsSheet>);});const views=tree.root.findAllByType('View');const container=views.find(node=>node.props.onLayout&&node.props.accessibilityRole!=='tablist');const tabs=views.find(node=>node.props.accessibilityRole==='tablist');await act(async()=>{container.props.onLayout({nativeEvent:{layout:{height:800}}});tabs.props.onLayout({nativeEvent:{layout:{height:48}}});});expect(tree.root.findByType('BottomSheetScrollView').props.style.maxHeight).toBeCloseTo(484);await act(async()=>tree.unmount());});

test('旋转后按当前容器宽度重建滚动内容，避免竖屏沿用横屏宽度',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(<ReaderSettingsSheet visible onClose={()=>{}} tab="read" onTabChange={()=>{}}>内容</ReaderSettingsSheet>);});
 const container=tree.root.findAllByType('View').find(node=>node.props.onLayout&&node.props.accessibilityRole!=='tablist');
 await act(async()=>container.props.onLayout({nativeEvent:{layout:{width:874,height:382}}}));
 expect(tree.root.findByType('BottomSheetScrollView').props.contentContainerStyle.width).toBe(874);
 await act(async()=>container.props.onLayout({nativeEvent:{layout:{width:402,height:778}}}));
 expect(tree.root.findByType('BottomSheetScrollView').props.contentContainerStyle.width).toBe(402);
 await act(async()=>tree.unmount());
});
