import {useEffect,useRef} from 'react';
import {shouldOpenImplicitSearchFlow} from './aggregateNavigation';

/** 没有显式入栈动作的搜索在主页面获得焦点时创建一次路由。 */
export function useImplicitSearchFlow(input:{screen:string;top:string|undefined;flowPresent:boolean;pendingId:number|null;aggregateResultPresent:boolean;aggregateResultOpen:boolean;onOpen:()=>void}):void {
 const opening=useRef(false);
 const {screen,top,flowPresent,pendingId,aggregateResultPresent,aggregateResultOpen,onOpen}=input;
 useEffect(()=>{
  if(screen!=='search'||top==='SearchFlow')opening.current=false;
  if(opening.current||!shouldOpenImplicitSearchFlow({screen,top,flowPresent,pendingId,aggregateResultPresent,aggregateResultOpen}))return;
  opening.current=true;
  onOpen();
 },[screen,top,flowPresent,pendingId,aggregateResultPresent,aggregateResultOpen,onOpen]);
}
