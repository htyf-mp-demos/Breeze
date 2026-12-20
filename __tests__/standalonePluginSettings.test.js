import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {StandalonePluginSettings} from '../src/plugin/StandalonePluginSettings';
import {PluginInvocationError} from '../src/plugin/bundleDispatcher';

const mockLoad=jest.fn(),mockCommit=jest.fn(),mockRequires=jest.fn(),mockParse=jest.fn();
jest.mock('../src/storage/storage',()=>({breezeStorage:{}}));
jest.mock('../src/plugin/PluginSettingsView',()=>({PluginSettingsView:props=>require('react').createElement('PluginSettingsView',props)}));
jest.mock('../src/plugin/pluginSettings',()=>({loadPluginSettings:(...args)=>mockLoad(...args),commitPluginSetting:(...args)=>mockCommit(...args),requiresPluginWebLogin:(...args)=>mockRequires(...args)}));
jest.mock('../src/plugin/webLogin',()=>({parseWebLogin:(...args)=>mockParse(...args)}));
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text'),Pressable:c('Pressable'),ActivityIndicator:c('ActivityIndicator'),StatusBar:{setBarStyle:jest.fn()}};});
jest.mock('react-native-safe-area-context',()=>({SafeAreaView:({children,...props})=>require('react').createElement('SafeAreaView',props,children)}));
global.IS_REACT_ACT_ENVIRONMENT=true;
beforeEach(()=>{mockLoad.mockReset();mockCommit.mockReset();mockRequires.mockReset().mockReturnValue(false);mockParse.mockReset();});

test('独立运行时加载并保存指定图源设置，离开时释放',async()=>{
 const plugin={call:jest.fn()},dispose=jest.fn(),open=jest.fn().mockResolvedValue({plugin,dispose});
 mockLoad.mockResolvedValue({sections:[],values:{mode:'old'},actions:[]});mockCommit.mockResolvedValue();let tree;
 await act(async()=>{tree=TestRenderer.create(<StandalonePluginSettings id="disabled" name="停用源" open={open} onBack={()=>{}} onWebLogin={()=>{}}/>);});
 expect(open).toHaveBeenCalledWith('disabled',expect.any(AbortSignal));
 expect(tree.root.findAllByType('Text').some(node=>node.props.children?.join?.('')==='停用源 设置')).toBe(true);
 await act(async()=>tree.root.findByType('PluginSettingsView').props.onCommit({key:'mode'},'new'));
 expect(mockCommit.mock.calls[0].slice(0,5)).toEqual([plugin,{},'disabled',{key:'mode'},'new']);
 expect(tree.root.findByType('PluginSettingsView').props.settings.values.mode).toBe('new');
 await act(async()=>tree.unmount());expect(dispose).toHaveBeenCalledTimes(1);
});

test('离开后才初始化完成的图源被释放且不会继续加载设置',async()=>{
 let resolve;const open=jest.fn(()=>new Promise(done=>{resolve=done;})),dispose=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<StandalonePluginSettings id="disabled" name="停用源" open={open} onBack={()=>{}} onWebLogin={()=>{}}/>);});
 await act(async()=>tree.unmount());await act(async()=>resolve({plugin:{call:jest.fn()},dispose}));
 expect(dispose).toHaveBeenCalledTimes(1);expect(mockLoad).not.toHaveBeenCalled();
});

test('加载失败可重试并释放旧运行时',async()=>{
 const first={plugin:{call:jest.fn()},dispose:jest.fn()},second={plugin:{call:jest.fn()},dispose:jest.fn()},open=jest.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);let tree;
 mockLoad.mockRejectedValueOnce(Error('加载失败')).mockResolvedValueOnce({sections:[],values:{},actions:[]});
 await act(async()=>{tree=TestRenderer.create(<StandalonePluginSettings id="disabled" name="停用源" open={open} onBack={()=>{}} onWebLogin={()=>{}}/>);});
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='重试').props.onPress());
 expect(first.dispose).toHaveBeenCalledTimes(1);expect(tree.root.findByType('PluginSettingsView')).toBeTruthy();
 await act(async()=>tree.unmount());expect(second.dispose).toHaveBeenCalledTimes(1);
});
test('图源调用错误优先显示原始错误而非堆栈',async()=>{
 const open=jest.fn().mockResolvedValue({plugin:{call:jest.fn()},dispose:jest.fn()});let tree;
 mockLoad.mockRejectedValue(new PluginInvocationError('stack trace',null,null,'图源未提供设置接口'));
 await act(async()=>{tree=TestRenderer.create(<StandalonePluginSettings id="disabled" name="停用源" open={open} onBack={()=>{}} onWebLogin={()=>{}}/>);});
 expect(tree.root.findAllByType('Text').some(node=>node.props.children==='图源未提供设置接口')).toBe(true);
 await act(async()=>tree.unmount());
});
test('网页登录返回后使用同一运行时刷新设置',async()=>{
 const plugin={call:jest.fn().mockResolvedValue({})},dispose=jest.fn(),open=jest.fn().mockResolvedValue({plugin,dispose}),onWebLogin=jest.fn();let tree;
 mockLoad.mockResolvedValueOnce({sections:[],values:{token:'old'},actions:[]}).mockResolvedValueOnce({sections:[],values:{token:'new'},actions:[]});
 mockRequires.mockReturnValue(true);mockParse.mockReturnValue({url:'https://example.com'});
 await act(async()=>{tree=TestRenderer.create(<StandalonePluginSettings id="disabled" name="停用源" open={open} onBack={()=>{}} onWebLogin={onWebLogin}/>);});
 await act(async()=>tree.root.findByType('PluginSettingsView').props.onAction('login'));
 expect(onWebLogin.mock.calls[0][1]).toBe(plugin);
 await act(async()=>onWebLogin.mock.calls[0][2]('登录完成'));
 expect(mockLoad).toHaveBeenCalledTimes(2);expect(tree.root.findByType('PluginSettingsView').props.settings.values.token).toBe('new');
 await act(async()=>tree.unmount());expect(dispose).toHaveBeenCalledTimes(1);
});
test('深色页面将主题传给设置内容',async()=>{
 const open=jest.fn().mockResolvedValue({plugin:{call:jest.fn()},dispose:jest.fn()});let tree;
 mockLoad.mockResolvedValue({sections:[],values:{},actions:[]});
 await act(async()=>{tree=TestRenderer.create(<StandalonePluginSettings id="disabled" name="停用源" dark open={open} onBack={()=>{}} onWebLogin={()=>{}}/>);});
 expect(tree.root.findByType('SafeAreaView').props.style.backgroundColor).toBe('#141218');expect(tree.root.findByType('PluginSettingsView').props.dark).toBe(true);
 await act(async()=>tree.unmount());
});
