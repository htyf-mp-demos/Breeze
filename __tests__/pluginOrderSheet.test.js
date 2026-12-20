import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {PluginOrderSheet} from '../src/plugin/PluginOrderSheet';

const mockNativeClose=jest.fn();
jest.mock('../src/ui/InTreeOverlay',()=>({InTreeOverlay:({visible,children})=>visible?children:null}));
jest.mock('../src/ui/SheetBackdrop',()=>({SheetBackdrop:()=>null}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:20,left:0,right:0})}));
jest.mock('react-native',()=>{const React=require('react'),c=name=>React.forwardRef(({children,...props},ref)=>React.createElement(name,{...props,ref},children));return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),PanResponder:{create:callbacks=>({panHandlers:{onResponderGrant:callbacks.onPanResponderGrant,onResponderMove:callbacks.onPanResponderMove,onResponderRelease:callbacks.onPanResponderRelease,onResponderTerminate:callbacks.onPanResponderTerminate}})}};});
jest.mock('@gorhom/bottom-sheet',()=>{const React=require('react'),c=name=>React.forwardRef(({children,...props},ref)=>React.createElement(name,{...props,ref},children));const Sheet=React.forwardRef(({children,...props},ref)=>{React.useImperativeHandle(ref,()=>({close:mockNativeClose}));return React.createElement('BottomSheet',props,children);});return {__esModule:true,default:Sheet,BottomSheetScrollView:c('BottomSheetScrollView')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
beforeEach(()=>mockNativeClose.mockClear());
const entries=[{id:'a',name:'甲',enabled:true},{id:'b',name:'乙',enabled:false},{id:'c',name:'丙',enabled:true}];

test('拖动只改变草稿，应用等待关闭动画后提交',async()=>{
 const onApply=jest.fn(),onClose=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<PluginOrderSheet visible plugins={entries} onClose={onClose} onApply={onApply} onReset={()=>{}}/>);});
 const handle=()=>tree.root.findAllByType('View').find(node=>node.props.accessibilityLabel==='调整甲顺序');
 await act(async()=>{handle().props.onResponderGrant({}, {y0:300});handle().props.onResponderMove({}, {dy:150,moveY:450});handle().props.onResponderRelease();});
 expect(onApply).not.toHaveBeenCalled();
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='应用').props.onPress());
 expect(mockNativeClose).toHaveBeenCalledTimes(1);expect(onApply).not.toHaveBeenCalled();
 await act(async()=>tree.root.findByType('BottomSheet').props.onClose());
 expect(onApply).toHaveBeenCalledWith(['b','c','a']);expect(onClose).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});
test('拖动取消恢复草稿，辅助功能可调整顺序',async()=>{
 const onApply=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<PluginOrderSheet visible plugins={entries} onClose={()=>{}} onApply={onApply} onReset={()=>{}}/>);});
 const handle=label=>tree.root.findAllByType('View').find(node=>node.props.accessibilityLabel===label);
 await act(async()=>{handle('调整甲顺序').props.onResponderGrant({}, {y0:300});handle('调整甲顺序').props.onResponderMove({}, {dy:150,moveY:450});handle('调整甲顺序').props.onResponderTerminate();});
 await act(async()=>handle('调整乙顺序').props.onAccessibilityAction({nativeEvent:{actionName:'decrement'}}));
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='应用').props.onPress());
 await act(async()=>tree.root.findByType('BottomSheet').props.onClose());expect(onApply).toHaveBeenCalledWith(['b','a','c']);
 await act(async()=>tree.unmount());
});
