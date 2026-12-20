import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {PluginWebLoginRouteView} from '../src/navigation/PluginWebLoginRouteView';
import {completeWebLoginSession,createWebLoginSession,getWebLoginSession} from '../src/navigation/webLoginSession';

jest.mock('react-native',()=>{const React=require('react');return {View:({children})=>React.createElement('View',null,children),Text:({children})=>React.createElement('Text',null,children)};});
jest.mock('../src/plugin/PluginWebLoginView',()=>{const React=require('react');return {PluginWebLoginView:props=>React.createElement('PluginWebLoginView',props)};});
global.IS_REACT_ACT_ENVIRONMENT=true;

test('登录路由将参数对应的会话交给页面，完成后调用回调并清理',async()=>{
 const onDispose=jest.fn(),onComplete=jest.fn();
 const config={title:'图源登录'},plugin={call:jest.fn()};
 const id=createWebLoginSession({config,plugin,onDispose,onComplete});
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginWebLoginRouteView sessionId={id}/>);});
 const view=tree.root.findByType('PluginWebLoginView');
 expect(view.props.config).toBe(config);expect(view.props.plugin).toBe(plugin);
 await act(async()=>view.props.onComplete('成功'));
 expect(onComplete).toHaveBeenCalledWith('成功');expect(onDispose).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());expect(onDispose).toHaveBeenCalledTimes(1);
});

test('路由卸载（包括系统返回）清理会话并忽略迟到的登录结果',async()=>{
 const onDispose=jest.fn(),onComplete=jest.fn();
 const id=createWebLoginSession({config:{},plugin:{},onDispose,onComplete});
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginWebLoginRouteView sessionId={id}/>);});
 await act(async()=>tree.unmount());
 completeWebLoginSession(id,'迟到');
 expect(getWebLoginSession(id)).toBeUndefined();expect(onDispose).toHaveBeenCalledTimes(1);expect(onComplete).not.toHaveBeenCalled();
});
