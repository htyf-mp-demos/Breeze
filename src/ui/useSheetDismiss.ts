import {useCallback,useEffect,useRef} from 'react';
import type BottomSheet from '@gorhom/bottom-sheet';

/** 先播放关闭动画，再通知页面卸载；选择章节等动作也在动画结束后执行。 */
export function useSheetDismiss(onDismiss:()=>void,visible=true){
 const sheet=useRef<BottomSheet>(null),closing=useRef(false),finished=useRef(false),after=useRef<(()=>void)|null>(null),dismiss=useRef(onDismiss);
 dismiss.current=onDismiss;
 useEffect(()=>{if(visible){closing.current=false;finished.current=false;after.current=null;}},[visible]);
 const onClosed=useCallback(()=>{if(finished.current)return;finished.current=true;closing.current=false;const action=after.current;after.current=null;(action??dismiss.current)();},[]);
 const close=useCallback((action?:()=>void)=>{if(closing.current||finished.current)return;closing.current=true;after.current=typeof action==='function'?action:null;if(sheet.current)sheet.current.close();else onClosed();},[onClosed]);
 return {sheet,close,onClosed};
}
