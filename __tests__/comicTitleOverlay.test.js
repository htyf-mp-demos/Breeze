import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {ComicTitleOverlay} from '../src/reader/ComicTitleOverlay';
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text')};});
jest.mock('react-native-svg',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Defs:c('Defs'),LinearGradient:c('LinearGradient'),Rect:c('Rect'),Stop:c('Stop')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('标题限制三行且渐变覆盖整个标题容器',async()=>{let tree;await act(async()=>{tree=TestRenderer.create(<ComicTitleOverlay title="漫画标题"/>);});const [view,gradient]=tree.root.findAllByType('View'),title=tree.root.findByType('Text');expect(view.props.style).toMatchObject({paddingTop:20,paddingBottom:5,paddingHorizontal:5});expect(view.props.style.height).toBeUndefined();expect(gradient.props.style).toMatchObject({position:'absolute',top:0,bottom:0,left:0,right:0});expect(title.props.numberOfLines).toBe(3);expect(title.props.children).toBe('漫画标题');await act(async()=>tree.unmount());});
