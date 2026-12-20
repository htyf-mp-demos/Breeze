import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {DetailRouteView} from '../src/reader/DetailRouteView';
import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';
global.IS_REACT_ACT_ENVIRONMENT=true;
test('系统返回交给当前详情控制器，控制器退出后允许导航移除',async()=>{
 const bridge=new ReaderRouteBridge(),back=jest.fn(),remove=jest.fn(),navigation={getState:()=>({routes:[{name:'Main'},{name:'Detail'}]}),addListener:jest.fn((_,listener)=>{remove.listener=listener;return remove;})};
 bridge.publish({content:<Item label="子漫画"/>,active:true,onBack:back});let tree;await act(async()=>{tree=TestRenderer.create(<DetailRouteView bridge={bridge} navigation={navigation}/>);});
 const preventDefault=jest.fn();await act(async()=>remove.listener({preventDefault}));expect(preventDefault).toHaveBeenCalledTimes(1);expect(back).toHaveBeenCalledTimes(1);
 await act(async()=>bridge.publish({content:<Item label="父漫画"/>,active:true,onBack:back}));expect(tree.root.findByType('Item').props.label).toBe('父漫画');
 await act(async()=>bridge.clear());preventDefault.mockClear();await act(async()=>remove.listener({preventDefault}));expect(preventDefault).not.toHaveBeenCalled();expect(back).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());expect(remove).toHaveBeenCalledTimes(1);
});
function Item(props){return React.createElement('Item',props);}
test('父详情已恢复时允许多余的推荐详情路由出栈',async()=>{const bridge=new ReaderRouteBridge(),back=jest.fn(),dispose=jest.fn(),navigation={getState:()=>({routes:[{name:'Main'},{name:'Detail'},{name:'Detail'}]}),addListener:(_,fn)=>{dispose.listener=fn;return dispose;}};bridge.publish({content:<Item label="父"/>,active:true,depth:1,onBack:back});let tree;await act(async()=>{tree=TestRenderer.create(<DetailRouteView navigation={navigation} bridge={bridge} focused/>);});const preventDefault=jest.fn();await act(async()=>dispose.listener({preventDefault}));expect(preventDefault).not.toHaveBeenCalled();expect(back).not.toHaveBeenCalled();await act(async()=>tree.update(<DetailRouteView navigation={navigation} bridge={bridge} focused={false}/>));expect(tree.root.findAllByType('Item')).toHaveLength(0);await act(async()=>tree.unmount());});

test('栈深尚未同步时不提前挂载父详情',async()=>{const bridge=new ReaderRouteBridge(),navigation={getState:()=>({routes:[{name:'Main'},{name:'Detail'},{name:'Detail'}]}),addListener:()=>()=>{}};bridge.publish({content:<Item label="父"/>,active:true,depth:1,onBack:()=>{}});let tree;await act(async()=>{tree=TestRenderer.create(<DetailRouteView navigation={navigation} bridge={bridge} focused stackDepth={2}/>);});expect(tree.root.findAllByType('Item')).toHaveLength(0);await act(async()=>tree.update(<DetailRouteView navigation={navigation} bridge={bridge} focused stackDepth={1}/>));expect(tree.root.findByType('Item').props.label).toBe('父');await act(async()=>tree.unmount());});
