import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {ReaderZoom} from '../src/reader/ReaderZoom';

jest.mock('react-native',()=>{
 const React=require('react');
 return {View:({children,...props})=>React.createElement('View',props,children),PanResponder:{create:config=>({panHandlers:config})}};
});
global.IS_REACT_ACT_ENVIRONMENT=true;

test('区分正在缩放和手势结束后的放大状态，支持外部还原',async()=>{
 const controls=React.createRef();let tree,tap;
 await act(async()=>{tree=TestRenderer.create(<ReaderZoom controlsRef={controls} doubleTapMode="zoom" filterOpacity={0} onDoubleMenu={()=>{}}>{(_locked,_reset,dispatchTap)=>{tap=dispatchTap;return null;}}</ReaderZoom>);});
 const view=tree.root.findAllByType('View')[0],touch={nativeEvent:{touches:[{pageX:150,pageY:300}]}};
 await act(async()=>{view.props.onLayout({nativeEvent:{layout:{width:300,height:600}}});tap({x:150,y:300},()=>{});tap({x:150,y:300},()=>{});});
 expect(controls.current.isInteracting()).toBe(false);
 expect(tree.root.findAllByType('View')[1].props.style.transform[2].scale).toBeGreaterThan(1);
 await act(async()=>view.props.onPanResponderGrant(touch));
 expect(controls.current.isInteracting()).toBe(true);
 await act(async()=>view.props.onPanResponderRelease(touch,{vx:0,vy:0}));
 expect(controls.current.isInteracting()).toBe(false);
 await act(async()=>controls.current.reset());
 expect(tree.root.findAllByType('View')[1].props.style.transform[2].scale).toBe(1);
 await act(async()=>tree.unmount());
});

test('第二根手指按下时立即锁定阅读滚动，松开后恢复',async()=>{
 const onLockChange=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<ReaderZoom doubleTapMode="off" filterOpacity={0} onDoubleMenu={()=>{}} onLockChange={onLockChange}>{()=>null}</ReaderZoom>);});
 const view=tree.root.findAllByType('View')[0];
 const one={nativeEvent:{touches:[{pageX:100,pageY:100}]}},two={nativeEvent:{touches:[{pageX:100,pageY:100},{pageX:200,pageY:100}]}};
 expect(view.props.onStartShouldSetPanResponderCapture(one)).toBe(false);
 expect(view.props.onStartShouldSetPanResponderCapture(two)).toBe(true);
 await act(async()=>view.props.onPanResponderGrant(two));
 expect(onLockChange).toHaveBeenLastCalledWith(true);
 await act(async()=>view.props.onPanResponderEnd(one));
 expect(onLockChange).toHaveBeenLastCalledWith(false);
 await act(async()=>view.props.onPanResponderStart(two));
 expect(onLockChange).toHaveBeenLastCalledWith(true);
 await act(async()=>view.props.onPanResponderTerminate());
 expect(onLockChange).toHaveBeenLastCalledWith(false);
 await act(async()=>tree.unmount());
});

test('已经放大时抬起一指仍锁定滚动，直至还原缩放',async()=>{
 const onLockChange=jest.fn();let tree,tap,reset;
 await act(async()=>{tree=TestRenderer.create(<ReaderZoom doubleTapMode="zoom" filterOpacity={0} onDoubleMenu={()=>{}} onLockChange={onLockChange}>{(_locked,resetZoom,dispatchTap)=>{reset=resetZoom;tap=dispatchTap;return null;}}</ReaderZoom>);});
 const view=tree.root.findAllByType('View')[0];
 await act(async()=>{view.props.onLayout({nativeEvent:{layout:{width:300,height:600}}});tap({x:150,y:300},()=>{});tap({x:150,y:300},()=>{});});
 expect(onLockChange).toHaveBeenLastCalledWith(true);
 await act(async()=>view.props.onPanResponderEnd({nativeEvent:{touches:[{pageX:150,pageY:300}]}}));
 expect(onLockChange).toHaveBeenLastCalledWith(true);
 await act(async()=>reset());expect(onLockChange).toHaveBeenLastCalledWith(false);
 await act(async()=>tree.unmount());
});

test('放大后松手继续平移，新的触摸和重置均中止惯性',async()=>{
 let next=0,frames=new Map(),tree,tap,reset;
 const oldRequest=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame;
 global.requestAnimationFrame=fn=>{const id=++next;frames.set(id,fn);return id;};
 global.cancelAnimationFrame=id=>frames.delete(id);
 const runFrame=async time=>{const [id,callback]=frames.entries().next().value;frames.delete(id);await act(async()=>callback(time));};
 try {
  await act(async()=>{tree=TestRenderer.create(<ReaderZoom doubleTapMode="zoom" filterOpacity={0} onDoubleMenu={()=>{}}>{(_locked,resetZoom,dispatchTap)=>{reset=resetZoom;tap=dispatchTap;return null;}}</ReaderZoom>);});
  const view=tree.root.findAllByType('View')[0],touch={nativeEvent:{touches:[{pageX:150,pageY:300}]}};
  await act(async()=>{view.props.onLayout({nativeEvent:{layout:{width:300,height:600}}});tap({x:150,y:300},()=>{});tap({x:150,y:300},()=>{});view.props.onPanResponderGrant(touch);view.props.onPanResponderMove(touch);view.props.onPanResponderRelease(touch,{vx:1,vy:0});});
  expect(frames.size).toBe(1);
  await runFrame(0);await runFrame(100);
  expect(tree.root.findAllByType('View')[1].props.style.transform[0].translateX).toBeGreaterThan(0);
  await act(async()=>view.props.onStartShouldSetPanResponderCapture(touch));
  expect(frames.size).toBe(0);
  await act(async()=>{view.props.onPanResponderGrant(touch);view.props.onPanResponderMove(touch);view.props.onPanResponderRelease(touch,{vx:1,vy:0});reset();});
  expect(frames.size).toBe(0);
  await act(async()=>tree.unmount());
 } finally {global.requestAnimationFrame=oldRequest;global.cancelAnimationFrame=oldCancel;}
});

test('拖动后停住再松手不会沿用上一次的速度',async()=>{
 let tree,tap;const clock=jest.spyOn(performance,'now');
 const oldRequest=global.requestAnimationFrame;global.requestAnimationFrame=jest.fn();
 try {
  await act(async()=>{tree=TestRenderer.create(<ReaderZoom doubleTapMode="zoom" filterOpacity={0} onDoubleMenu={()=>{}}>{(_locked,_reset,dispatchTap)=>{tap=dispatchTap;return null;}}</ReaderZoom>);});
  const view=tree.root.findAllByType('View')[0],touch={nativeEvent:{touches:[{pageX:150,pageY:300}]}};
  clock.mockReturnValue(100);
  await act(async()=>{view.props.onLayout({nativeEvent:{layout:{width:300,height:600}}});tap({x:150,y:300},()=>{});tap({x:150,y:300},()=>{});view.props.onPanResponderGrant(touch);view.props.onPanResponderMove(touch);});
  clock.mockReturnValue(141);
  await act(async()=>view.props.onPanResponderRelease(touch,{vx:1,vy:0}));
  expect(global.requestAnimationFrame).not.toHaveBeenCalled();
  await act(async()=>tree.unmount());
 } finally {clock.mockRestore();global.requestAnimationFrame=oldRequest;}
});
