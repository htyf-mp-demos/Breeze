import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {SearchResultBar} from '../src/plugin/SearchResultBar';
jest.mock('react-native',()=>{const React=require('react');const c=name=>React.forwardRef(({children,...props},ref)=>React.createElement(name,{...props,ref},children));return {Pressable:c('Pressable'),Text:c('Text'),View:c('View')};});
jest.mock('@htyf-mp/js-sdk',()=>({__esModule:true,default:{getMenuButtonBoundingClientRect:()=>null}}));
jest.mock('react-native-svg',()=>{const React=require('react');return {__esModule:true,default:({children,...props})=>React.createElement('Svg',props,children),Path:props=>React.createElement('Path',props)};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('结果栏将返回、修改关键词和筛选交给对应动作',async()=>{
 const back=jest.fn(),edit=jest.fn(),filter=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<SearchResultBar keyword="漫画" disabled={false} onBack={back} onEdit={edit} onFilter={filter}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,56)})});});
 for(const label of ['返回','修改搜索关键词','筛选'])await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label).props.onPress());
 expect(back).toHaveBeenCalledTimes(1);expect(edit).toHaveBeenCalledTimes(1);expect(filter).toHaveBeenCalledTimes(1);expect(tree.root.findAllByType('Text').some(node=>String(node.props.children).includes('漫画'))).toBe(true);
 await act(async()=>tree.unmount());
});
