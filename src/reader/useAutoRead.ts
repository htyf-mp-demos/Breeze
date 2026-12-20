import {useEffect, useRef} from 'react';
import {AppState} from 'react-native';

/** 仅前台且启用时计时；平滑模式限制帧间隔，避免前后台切换后跳跃。 */
export function useAutoRead(enabled:boolean,intervalMs:number,tick:(deltaMs?:number)=>void,smooth=false,canTick=true) {
  const callback=useRef(tick);callback.current=tick;
  const allowed=useRef(canTick);allowed.current=canTick;
  useEffect(()=>{
    let timer:ReturnType<typeof setInterval>|null=null,frame:number|null=null,last:number|null=null;
    const stop=()=>{if(timer!==null)clearInterval(timer);if(frame!==null)cancelAnimationFrame(frame);timer=null;frame=null;last=null;};
    const runFrame=(time:number)=>{if(last!==null&&allowed.current)callback.current(Math.min(48,Math.max(0,time-last)));last=time;frame=requestAnimationFrame(runFrame);};
    const sync=(active:boolean)=>{stop();if(active&&enabled){if(smooth)frame=requestAnimationFrame(runFrame);else timer=setInterval(()=>{if(allowed.current)callback.current();},intervalMs);}};
    sync(AppState.currentState==='active');
    const subscription=AppState.addEventListener('change',state=>sync(state==='active'));
    return()=>{subscription.remove();stop();};
  },[enabled,intervalMs,smooth]);
}
