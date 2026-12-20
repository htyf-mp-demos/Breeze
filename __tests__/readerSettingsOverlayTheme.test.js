import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {InTreeOverlayProvider} from '../src/ui/InTreeOverlay';
import {ReaderSettingsSheet,ReaderSettingChoices,ReaderSettingSwitch} from '../src/reader/ReaderControls';
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('@gorhom/bottom-sheet',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('BottomSheet'),BottomSheetView:c('BottomSheetView'),BottomSheetScrollView:c('BottomSheetScrollView')};});
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),Switch:c('Switch'),useWindowDimensions:()=>({width:390,height:844}),BackHandler:{addEventListener:()=>({remove:()=>{}})}};});
jest.mock('react-native-svg',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
test('根浮层中深色主题传递给所有设置选项并可切回浅色',async()=>{
 const render=dark=><InTreeOverlayProvider insets={{top:0,bottom:0}}><ReaderSettingsSheet visible dark={dark} onClose={()=>{}} tab="read" onTabChange={()=>{}}><ReaderSettingSwitch title="状态栏" subtitle="说明" value={false} onChange={()=>{}}/><ReaderSettingChoices title="模式" value="light" options={[{value:'light',label:'浅色'},{value:'dark',label:'深色'}]} onChange={()=>{}}/></ReaderSettingsSheet></InTreeOverlayProvider>;
 let tree;await act(async()=>{tree=TestRenderer.create(render(true));});
 const text=()=>tree.root.findAllByType('Text').find(x=>x.props.children==='状态栏');
 expect(text().props.style.color).toBe('#e6e0e9');
 expect(tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel==='深色').props.style.backgroundColor).toBe('#2b2930');
 await act(async()=>tree.update(render(false)));expect(text().props.style.color).toBe('#25212a');
 await act(async()=>tree.unmount());
});
