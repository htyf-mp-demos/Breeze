import React,{forwardRef,useImperativeHandle} from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {useSheetDismiss} from '../src/ui/useSheetDismiss';
global.IS_REACT_ACT_ENVIRONMENT=true;
test('先请求关闭动画，动画结束后才执行回调，重复请求不会重复触发',async()=>{
 const animate=jest.fn(),done=jest.fn(),select=jest.fn();let trigger,finish,tree;
 const Sheet=forwardRef((props,ref)=>{useImperativeHandle(ref,()=>({close:animate}));return null;});
 function Example(){const {sheet,close,onClosed}=useSheetDismiss(done);trigger=close;finish=onClosed;return <Sheet ref={sheet}/>;}
 await act(async()=>{tree=TestRenderer.create(<Example/>);});
 await act(async()=>{trigger(select);trigger();});expect(animate).toHaveBeenCalledTimes(1);expect(select).not.toHaveBeenCalled();expect(done).not.toHaveBeenCalled();
 await act(async()=>{finish();finish();});expect(select).toHaveBeenCalledTimes(1);expect(done).not.toHaveBeenCalled();
 await act(async()=>tree.unmount());
});

test('关闭按钮传入点击事件时不误当作关闭后回调',async()=>{
 const animate=jest.fn(),done=jest.fn();let trigger,finish,tree;
 const Sheet=forwardRef((props,ref)=>{useImperativeHandle(ref,()=>({close:animate}));return null;});
 function Example(){const {sheet,close,onClosed}=useSheetDismiss(done);trigger=close;finish=onClosed;return <Sheet ref={sheet}/>;}
 await act(async()=>{tree=TestRenderer.create(<Example/>);});
 await act(async()=>trigger({nativeEvent:{}}));expect(animate).toHaveBeenCalledTimes(1);expect(done).not.toHaveBeenCalled();
 await act(async()=>finish());expect(done).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());
});
