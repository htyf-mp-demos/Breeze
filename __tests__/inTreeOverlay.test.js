import React,{useState} from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {InTreeOverlay,InTreeOverlayProvider,useConfirmDialog} from '../src/ui/InTreeOverlay';
let back;
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('@gorhom/bottom-sheet',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('BottomSheet'),BottomSheetView:c('BottomSheetView')};});
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),BackHandler:{addEventListener:jest.fn((event,handler)=>{back=handler;return {remove:()=>{back=undefined;}};})}};});
test('浮层在根视图内叠放，返回键先关闭最上层',async()=>{
 function Example(){const [one,setOne]=useState(true),[two,setTwo]=useState(true);return <><InTreeOverlay visible={one} onRequestClose={()=>setOne(false)}><ViewItem name="one"/></InTreeOverlay><InTreeOverlay visible={two} onRequestClose={()=>setTwo(false)}><ViewItem name="two"/></InTreeOverlay></>;}
 function ViewItem({name}){return <>{name}</>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<InTreeOverlayProvider insets={{top:10,bottom:20}}><Example/></InTreeOverlayProvider>);});
 expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(2);
 await act(async()=>back());expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(1);
 await act(async()=>back());expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(0);
 await act(async()=>tree.unmount());
});
test('确认后可打开下一次确认，取消不会执行删除',async()=>{
 const execute=jest.fn(),cancel=jest.fn();
 function Example(){const confirm=useConfirmDialog();return <Trigger open={()=>confirm({title:'第一次',description:'确认',confirmText:'继续',cancelText:'取消',onConfirm:()=>confirm({title:'第二次',description:'确认',confirmText:'删除',cancelText:'返回',onConfirm:execute,onCancel:cancel})})}/>;}
 function Trigger({open}){return <trigger onPress={open}/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<InTreeOverlayProvider insets={{top:0,bottom:0}}><Example/></InTreeOverlayProvider>);});
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label).props.onPress();
 await act(async()=>tree.root.findByType('trigger').props.onPress());await act(async()=>press('继续'));
 expect(tree.root.findAllByType('Text').some(node=>node.props.children==='第二次')).toBe(true);
 await act(async()=>press('返回'));expect(cancel).toHaveBeenCalledTimes(1);expect(execute).not.toHaveBeenCalled();
 expect(tree.root.findAllByType('View').filter(node=>node.props.testID==='in-tree-overlay')).toHaveLength(0);await act(async()=>tree.unmount());
});

test('不允许点遮罩关闭的确认框仍可取消或确认',async()=>{const done=jest.fn(),cancel=jest.fn();function Example(){const confirm=useConfirmDialog();return <trigger onPress={()=>confirm({title:'跳转',description:'是否跳转',confirmText:'确定',cancelText:'取消',dismissOnBackdrop:false,onConfirm:done,onCancel:cancel})}/>;}let tree;await act(async()=>{tree=TestRenderer.create(<InTreeOverlayProvider insets={{top:0,bottom:0}}><Example/></InTreeOverlayProvider>);});await act(async()=>tree.root.findByType('trigger').props.onPress());const find=label=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label);const backdrop=tree.root.findByType('BottomSheet').props.backdropComponent({});expect(backdrop.props.dismissible).toBe(false);expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(1);await act(async()=>find('取消').props.onPress());expect(cancel).toHaveBeenCalledTimes(1);expect(done).not.toHaveBeenCalled();await act(async()=>tree.unmount());});

test('确认弹窗使用 bottom sheet，下滑取消且重复关闭只调用一次',async()=>{const cancel=jest.fn(),done=jest.fn();function Example(){const confirm=useConfirmDialog();return <trigger onPress={()=>confirm({title:'提示',description:'继续吗',confirmText:'继续',cancelText:'取消',onConfirm:done,onCancel:cancel})}/>;}let tree;await act(async()=>{tree=TestRenderer.create(<InTreeOverlayProvider insets={{top:0,bottom:0}}><Example/></InTreeOverlayProvider>);});await act(async()=>tree.root.findByType('trigger').props.onPress());const sheet=tree.root.findByType('BottomSheet');expect(sheet.props.enablePanDownToClose).toBe(true);await act(async()=>{sheet.props.onClose();sheet.props.onClose();});expect(cancel).toHaveBeenCalledTimes(1);expect(done).not.toHaveBeenCalled();await act(async()=>tree.unmount());});

test('阅读浮层覆盖完整根视图，其他浮层继续避开安全区',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(<InTreeOverlayProvider insets={{top:59,bottom:34}}><InTreeOverlay fullScreen onRequestClose={()=>{}}><ViewItem label="阅读"/></InTreeOverlay><InTreeOverlay onRequestClose={()=>{}}><ViewItem label="普通"/></InTreeOverlay></InTreeOverlayProvider>);});
 const overlays=tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay');
 expect(overlays).toHaveLength(2);expect(overlays[0].props.style).toMatchObject({top:0,bottom:0,left:0,right:0});expect(overlays[1].props.style).toMatchObject({top:59,bottom:34});
 await act(async()=>tree.unmount());
});
function ViewItem({label}){return <>{label}</>;}
