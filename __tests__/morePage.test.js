import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {MorePage} from '../src/ui/MorePage';

jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),ScrollView:c('ScrollView'),Pressable:c('Pressable'),Image:c('Image')};});
jest.mock('react-native-svg',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;

test('更多页显示原版图标、常用分组及可用入口',async()=>{
 const actions={onDownloads:jest.fn(),onSync:jest.fn(),onFollows:jest.fn(),onBookmarks:jest.fn(),onSettings:jest.fn(),onPlugins:jest.fn(),onSearch:jest.fn()};let tree;
 await act(async()=>{tree=TestRenderer.create(<MorePage icon={1} {...actions}/>);});
 expect(tree.root.findByType('Image').props.source).toBe(1);
 const buttons=tree.root.findAllByType('Pressable');
 expect(buttons.map(node=>node.props.accessibilityLabel)).toEqual(['下载任务','同步','追更','搜索书签','设置','图源管理','搜索漫画']);
 await act(async()=>buttons[0].props.onPress());expect(actions.onDownloads).toHaveBeenCalledTimes(1);
 await act(async()=>buttons[1].props.onPress());expect(actions.onSync).toHaveBeenCalledTimes(1);
 await act(async()=>buttons[3].props.onPress());expect(actions.onBookmarks).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(<MorePage icon={1} {...actions} showBookmarks={false}/>));
 expect(tree.root.findAllByType('Pressable').some(node=>node.props.accessibilityLabel==='搜索书签')).toBe(false);
 await act(async()=>tree.unmount());
});

test('深色模式使用深色背景与浅色文字',async()=>{
 const noop=()=>{};let tree;
 await act(async()=>{tree=TestRenderer.create(<MorePage dark icon={1} onDownloads={noop} onSync={noop} onFollows={noop} onBookmarks={noop} onSettings={noop} onPlugins={noop} onSearch={noop}/>);});
 expect(tree.root.findByType('ScrollView').props.style.backgroundColor).toBe('#141218');
 expect(tree.root.findAllByType('Text').find(node=>node.props.children==='Breeze').props.style.color).toBe('#e6e0e9');
 await act(async()=>tree.unmount());
});

test('追更有未读更新时显示数量提示并维持入口操作',async()=>{
 const noop=()=>{},onFollows=jest.fn(),actions={onDownloads:noop,onSync:noop,onFollows,onBookmarks:noop,onSettings:noop,onPlugins:noop,onSearch:noop};let tree;
 await act(async()=>{tree=TestRenderer.create(<MorePage icon={1} {...actions} followUpdateCount={2}/>);});
 const row=tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='追更');
 expect(row.props.accessibilityHint).toBe('2 部漫画有未读更新');expect(row.findAllByType('Text').some(node=>node.props.children==='NEW')).toBe(true);
 await act(async()=>row.props.onPress());expect(onFollows).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(<MorePage icon={1} {...actions} followUpdateCount={99}/>));
 expect(tree.root.findAllByType('Text').some(node=>node.props.children==='99+')).toBe(true);
 await act(async()=>tree.update(<MorePage icon={1} {...actions} followUpdateCount={0}/>));
 expect(tree.root.findAllByType('Text').some(node=>node.props.children==='NEW'||node.props.children==='99+')).toBe(false);
 await act(async()=>tree.unmount());
});
