import {useCallback,useEffect,useRef,useState} from 'react';
import {einkStages,type EinkRefreshMode} from './einkRefresh';
/** 各阶段先等一次绘制再计时；卸载时清除计划任务。 */
export function useEinkFlash(){
 const [color,setColor]=useState<'white'|'black'|null>(null);
 const running=useRef(false),frame=useRef<number|undefined>(undefined),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const stop=useCallback(()=>{if(frame.current!==undefined)cancelAnimationFrame(frame.current);if(timer.current!==undefined)clearTimeout(timer.current);frame.current=undefined;timer.current=undefined;running.current=false;setColor(null);},[]);
 useEffect(()=>()=>{if(frame.current!==undefined)cancelAnimationFrame(frame.current);if(timer.current!==undefined)clearTimeout(timer.current);running.current=false;},[]);
 const start=useCallback((mode:EinkRefreshMode,delay:number)=>{const stages=einkStages(mode);if(running.current||!stages.length)return false;running.current=true;let index=0;const advance=()=>{if(index>=stages.length){running.current=false;setColor(null);return;}setColor(stages[index++]);frame.current=requestAnimationFrame(()=>{frame.current=undefined;timer.current=setTimeout(advance,Math.max(50,Math.min(500,delay)));});};advance();return true;},[]);
 return {color,start,stop};
}
