import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {PreloadSettingsSection} from '../src/reader/PreloadSettingsSection';
jest.mock('../src/ui/InTreeOverlay',()=>({InTreeOverlay:({visible,children,...props})=>visible?require('react').createElement('Overlay',props,children):null}));
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),ScrollView:c('ScrollView'),useWindowDimensions:()=>({width:390,height:844})};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('预加载数值菜单只提供源端范围，选中后更新对应值并关闭',async()=>{
 const onChange=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<PreloadSettingsSection settings={{images:3,chapters:1}} onChange={onChange}/>);});
 const buttons=()=>tree.root.findAllByType('Pressable');
 await act(async()=>buttons().find(x=>x.props.accessibilityLabel==='预加载图片数量').props.onPress());
 expect(tree.root.findByType('BottomSheet').props.enablePanDownToClose).toBe(true);
 let options=buttons().filter(x=>x.props.accessibilityRole==='radio');expect(options.map(x=>x.props.accessibilityLabel)).toEqual(['2','3','4','5','6','7','8','9','10']);expect(options[1].props.accessibilityState.checked).toBe(true);
 await act(async()=>options[3].props.onPress());expect(onChange).toHaveBeenCalledWith({images:5});expect(tree.root.findAllByType('Overlay')).toHaveLength(0);
 await act(async()=>buttons().find(x=>x.props.accessibilityLabel==='预加载章节数量').props.onPress());options=buttons().filter(x=>x.props.accessibilityRole==='radio');expect(options.map(x=>x.props.accessibilityLabel)).toEqual(['1','2','3']);await act(async()=>options[2].props.onPress());expect(onChange).toHaveBeenCalledWith({chapters:3});
 await act(async()=>tree.unmount());
});
