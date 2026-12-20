import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {FavoriteFolderCard} from '../src/reader/FavoriteFolderCard';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {Pressable:c('Pressable'),Text:c('Text'),View:c('View')};});
jest.mock('react-native-svg',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path'),Defs:c('Defs'),LinearGradient:c('LinearGradient'),Stop:c('Stop'),Rect:c('Rect')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('文件夹卡片支持网格和详情尺寸及选择反馈',async()=>{
 let tree;const onPress=jest.fn(),onLongPress=jest.fn();
 const view=(detailed,selected)=><FavoriteFolderCard name="测试夹" width={120} detailed={detailed} selected={selected} selectionMode onPress={onPress} onLongPress={onLongPress}/>;
 await act(async()=>{tree=TestRenderer.create(view(false,true));});
 let button=tree.root.findByType('Pressable');expect(button.props.style.height).toBe(160);expect(button.props.accessibilityState.selected).toBe(true);
 await act(async()=>{button.props.onPress();button.props.onLongPress();});expect(onPress).toHaveBeenCalledTimes(1);expect(onLongPress).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(view(true,false)));button=tree.root.findByType('Pressable');expect(button.props.style.height).toBe(64);expect(button.props.accessibilityState.selected).toBe(false);
 await act(async()=>tree.unmount());
});
