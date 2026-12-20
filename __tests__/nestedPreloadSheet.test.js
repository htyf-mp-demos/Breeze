import React,{useState} from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {InTreeOverlay,InTreeOverlayProvider} from '../src/ui/InTreeOverlay';
import {PreloadSettingsSection} from '../src/reader/PreloadSettingsSection';
let back;
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),useWindowDimensions:()=>({width:390,height:844}),BackHandler:{addEventListener:jest.fn((event,handler)=>{back=handler;return {remove:()=>{back=undefined;}};})}};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('嵌套预加载选项按返回键先关闭上层，底层设置及值保留',async()=>{
 const changes=jest.fn();function Example(){const [visible,setVisible]=useState(true);return <InTreeOverlay visible={visible} onRequestClose={()=>setVisible(false)}><PreloadSettingsSection settings={{images:3,chapters:1}} onChange={changes}/></InTreeOverlay>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<InTreeOverlayProvider insets={{top:0,bottom:0}}><Example/></InTreeOverlayProvider>);});
 const overlays=()=>tree.root.findAllByType('View').filter(node=>node.props.testID==='in-tree-overlay');
 expect(overlays()).toHaveLength(1);
 await act(async()=>tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel==='预加载章节数量').props.onPress());
 expect(overlays()).toHaveLength(2);expect(overlays()[0].props.importantForAccessibility).toBe('no-hide-descendants');
 await act(async()=>back());expect(overlays()).toHaveLength(1);expect(changes).not.toHaveBeenCalled();
 expect(tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel==='预加载章节数量').props.accessibilityValue.text).toBe('1');
 await act(async()=>back());expect(overlays()).toHaveLength(0);await act(async()=>tree.unmount());
});
