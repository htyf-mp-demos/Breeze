import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {SyncSettingsScreen} from '../src/sync/SyncSettingsScreen';

const mockValues=new Map(),mockUpload=jest.fn(),mockTest=jest.fn(),mockDownload=jest.fn(),mockSync=jest.fn();
let mockConfirm;
jest.mock('../src/storage/storage',()=>({breezeStorage:{getString:key=>mockValues.get(key),set:(key,value)=>mockValues.set(key,value),getAllKeys:()=>[...mockValues.keys()]}}));
jest.mock('../src/sync/htyfReaderSync',()=>({htyfReaderSync:{upload:(...args)=>mockUpload(...args),testConnection:(...args)=>mockTest(...args),download:(...args)=>mockDownload(...args),sync:(...args)=>mockSync(...args)}}));
jest.mock('../src/ui/InTreeOverlay',()=>({useConfirmDialog:()=>options=>{mockConfirm=options;}}));
jest.mock('../src/sync/SyncServiceSheet',()=>({syncServiceName:type=>type==='none'?'不启用':type==='webdav'?'WebDAV':'S3',SyncServiceSheet:({visible,onSelect})=>visible?require('react').createElement('Pressable',{accessibilityLabel:'WebDAV',onPress:()=>onSelect('webdav')}):null}));
jest.mock('react-native-safe-area-context',()=>({SafeAreaView:({children,...props})=>require('react').createElement('SafeAreaView',props,children)}));
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {ActivityIndicator:c('ActivityIndicator'),Pressable:c('Pressable'),ScrollView:c('ScrollView'),Switch:c('Switch'),Text:c('Text'),TextInput:c('TextInput'),View:c('View'),StatusBar:{setBarStyle:jest.fn()}};});
global.IS_REACT_ACT_ENVIRONMENT=true;
beforeEach(()=>{mockValues.clear();mockUpload.mockReset().mockResolvedValue({});mockTest.mockReset().mockResolvedValue();mockDownload.mockReset().mockResolvedValue(true);mockSync.mockReset().mockResolvedValue({});mockConfirm=undefined;});
test('深色同步页使用深色背景和浅色文字',async()=>{let tree;await act(async()=>{tree=TestRenderer.create(<SyncSettingsScreen onBack={()=>{}} dark focused/>);});expect(tree.root.findByType('SafeAreaView').props.style.backgroundColor).toBe('#141218');expect(tree.root.findAllByType('Text').find(node=>node.props.children==='同步服务').props.style.color).toBe('#e6e0e9');await act(async()=>tree.unmount());});
test('选择服务后可进入独立配置页，覆盖上传等待确认',async()=>{
 mockValues.set('reader:sync:settings:v1',JSON.stringify({type:'none',webdav:{url:'https://example.com/dav',username:'alice',password:'secret'}}));
 const onOpenConfig=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<SyncSettingsScreen onBack={()=>{}} onOpenConfig={onOpenConfig}/>);});
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 await act(async()=>press('选择同步服务').props.onPress());await act(async()=>press('WebDAV').props.onPress());await act(async()=>press('同步配置').props.onPress());expect(onOpenConfig).toHaveBeenCalledTimes(1);
 await act(async()=>press('上传到云端').props.onPress());expect(mockUpload).not.toHaveBeenCalled();expect(mockConfirm.title).toBe('上传阅读数据');
 await act(async()=>mockConfirm.onConfirm());expect(mockUpload).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});

test('同步进行时禁止重复提交并显示错误',async()=>{
 mockValues.set('reader:sync:settings:v1',JSON.stringify({type:'none',webdav:{url:'https://example.com/dav',username:'alice',password:'secret'}}));let reject;mockSync.mockImplementation(()=>new Promise((_,fail)=>{reject=fail;}));let tree;
 await act(async()=>{tree=TestRenderer.create(<SyncSettingsScreen onBack={()=>{}}/>);});
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);
 await act(async()=>press('选择同步服务').props.onPress());await act(async()=>press('WebDAV').props.onPress());await act(async()=>press('同步').props.onPress());
 expect(press('同步').props.disabled).toBe(true);await act(async()=>press('同步').props.onPress());expect(mockSync).toHaveBeenCalledTimes(1);
 await act(async()=>reject(Error('连接失败')));expect(tree.root.findAllByType('Text').some(node=>node.props.children==='连接失败')).toBe(true);expect(press('同步').props.disabled).toBe(false);
 await act(async()=>tree.unmount());
});
test('未配置服务时只显示配置入口，不显示同步操作',async()=>{let tree;await act(async()=>{tree=TestRenderer.create(<SyncSettingsScreen onBack={()=>{}} onOpenConfig={()=>{}}/>);});const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);await act(async()=>press('选择同步服务').props.onPress());await act(async()=>press('WebDAV').props.onPress());expect(press('同步配置')).toBeTruthy();expect(press('上传到云端')).toBeUndefined();expect(tree.root.findAllByType('Switch').some(node=>node.props.accessibilityLabel==='自动同步')).toBe(false);await act(async()=>tree.unmount());});
