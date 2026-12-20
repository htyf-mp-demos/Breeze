import React, {useEffect, useImperativeHandle, useMemo, useRef, useState} from 'react';
import {PanResponder, View} from 'react-native';
import {boundZoom, doubleTapZoom, pinchZoom, type ZoomSize, type ZoomTransform} from './zoomGeometry';
import {TapCoordinator, type DoubleTapMode} from './tapCoordinator';
import {createZoomMomentum, hasRecentZoomMovement, zoomMomentumAt} from './zoomMomentum';

type Point={x:number;y:number};
const point=(touch:{pageX:number;pageY:number}):Point=>({x:touch.pageX,y:touch.pageY});
const midpoint=(a:Point,b:Point):Point=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

/** 双指缩放整个阅读视口，放大时由此组件接管平移，避免误翻页。 */
export type ReaderZoomControls={isInteracting:()=>boolean;reset:()=>void};
export function ReaderZoom({children,doubleTapMode,onDoubleMenu,onLockChange,filterOpacity,controlsRef}:{filterOpacity:number;controlsRef?:React.Ref<ReaderZoomControls>;onLockChange?:(locked:boolean)=>void;children:(locked:boolean,reset:()=>void,tap:(point:Point,single:()=>void)=>void,cancelTap:()=>void)=>React.ReactNode;doubleTapMode:DoubleTapMode;onDoubleMenu:()=>void}) {
  const view=useRef<React.ComponentRef<typeof View>>(null);
  const size=useRef<ZoomSize>({width:0,height:0}),origin=useRef<Point>({x:0,y:0});
  const transform=useRef<ZoomTransform>({scale:1,x:0,y:0});
  const [shown,setShown]=useState(transform.current),[locked,setLocked]=useState(false);
  const taps=useRef(new TapCoordinator());
  const animation=useRef<number|null>(null),usedMultiTouch=useRef(false),lastMoveTime=useRef<number|null>(null),interacting=useRef(false);
  const drag=useRef<{count:number;start:ZoomTransform;point:Point;distance:number}|null>(null);
  const update=(value:ZoomTransform)=>{transform.current=value;setShown(value);};
  const stopMomentum=()=>{if(animation.current!==null){cancelAnimationFrame(animation.current);animation.current=null;}};
  const responder=useMemo(()=>PanResponder.create({
    // 第二根手指落下即接管，不能等移动后才阻止列表或自动阅读滚动。
    onStartShouldSetPanResponderCapture:event=>{stopMomentum();return event.nativeEvent.touches.length>=2;},
    onMoveShouldSetPanResponderCapture:(event,gesture)=>event.nativeEvent.touches.length>=2 || (transform.current.scale>1.01 && Math.hypot(gesture.dx,gesture.dy)>3),
    onPanResponderGrant:event=>{interacting.current=true;stopMomentum();lastMoveTime.current=null;taps.current.cancel();view.current?.measureInWindow((x,y)=>{origin.current={x,y};});setLocked(true);const touches=event.nativeEvent.touches.map(point);usedMultiTouch.current=touches.length>=2;if(touches.length){const center=touches.length>1?midpoint(touches[0],touches[1]):touches[0];drag.current={count:touches.length>1?2:1,start:transform.current,point:center,distance:touches.length>1?distance(touches[0],touches[1]):0};}},
    onPanResponderStart:event=>{if(event.nativeEvent.touches.length>=2){usedMultiTouch.current=true;setLocked(true);}},
    onPanResponderEnd:event=>{setLocked(event.nativeEvent.touches.length>=2||transform.current.scale>1.01);},
    onPanResponderMove:event=>{const touches=event.nativeEvent.touches.map(point);if(!touches.length)return;lastMoveTime.current=performance.now();const count=touches.length>1?2:1,center=count===2?midpoint(touches[0],touches[1]):touches[0],span=count===2?distance(touches[0],touches[1]):0;
      if(!drag.current||drag.current.count!==count){drag.current={count,start:transform.current,point:center,distance:span};return;}
      const start=drag.current;if(count===2&&start.distance>0){const local=(p:Point)=>({x:p.x-origin.current.x,y:p.y-origin.current.y});update(pinchZoom(start.start,size.current,local(start.point),local(center),span/start.distance));}
      else if(count===1)update(boundZoom({...start.start,x:start.start.x+center.x-start.point.x,y:start.start.y+center.y-start.point.y},size.current));
    },
    onPanResponderRelease:(_event,gesture)=>{interacting.current=false;const momentum=!usedMultiTouch.current&&drag.current?.count===1&&hasRecentZoomMovement(lastMoveTime.current,performance.now())?createZoomMomentum(transform.current,gesture.vx,gesture.vy):null;drag.current=null;lastMoveTime.current=null;setLocked(transform.current.scale>1.01);
      if(momentum){let startTime:number|null=null;const frame=(time:number)=>{if(startTime===null)startTime=time;const elapsed=time-startTime;update(zoomMomentumAt(momentum,elapsed,size.current));animation.current=elapsed<momentum.durationMs?requestAnimationFrame(frame):null;};animation.current=requestAnimationFrame(frame);}},
    onPanResponderTerminate:()=>{interacting.current=false;drag.current=null;setLocked(transform.current.scale>1.01);},
    onPanResponderTerminationRequest:()=>false,
  }),[]);
  useEffect(()=>{onLockChange?.(locked);},[locked,onLockChange]);
  useEffect(()=>{taps.current.cancel();},[doubleTapMode]);
  useEffect(()=>()=>{stopMomentum();drag.current=null;taps.current.cancel();},[]);
  const reset=()=>{stopMomentum();update({scale:1,x:0,y:0});setLocked(false);};
  useImperativeHandle(controlsRef,()=>({isInteracting:()=>interacting.current,reset}));
  const tap=(p:Point,single:()=>void)=>taps.current.tap(p,doubleTapMode,single,()=>{
    if(doubleTapMode==='menu'){onDoubleMenu();return;}
    if(transform.current.scale>1.01){reset();return;}
    const x=p.x-origin.current.x,y=p.y-origin.current.y;
    update(doubleTapZoom(size.current,{x,y}));setLocked(true);
  });
  return <View ref={view} style={{flex:1,overflow:'hidden'}} onLayout={event=>{stopMomentum();const {width,height}=event.nativeEvent.layout;size.current={width,height};view.current?.measureInWindow((x,y)=>{origin.current={x,y};});update(boundZoom(transform.current,size.current));}} {...responder.panHandlers}>
    <View style={{flex:1,transform:[{translateX:shown.x},{translateY:shown.y},{scale:shown.scale}]}}>{children(locked,reset,tap,()=>taps.current.cancel())}</View>
    {filterOpacity>0&&<View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,backgroundColor:'#000',opacity:filterOpacity}}/>}
  </View>;
}
