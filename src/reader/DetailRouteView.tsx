import React,{useLayoutEffect,useSyncExternalStore} from 'react';
import type {ReaderRouteBridge} from './readerRouteBridge';
import type {DetailNavigation} from './detailNavigation';

type RemoveEvent={preventDefault:()=>void;data?:{action?:{type:string}}};
type Navigation={getState:()=>{routes:readonly {name:string}[]};addListener:(name:'beforeRemove',callback:(event:RemoveEvent)=>void)=>()=>void};
/** 导航返回先交由详情控制器处理，以恢复来源或父漫画。 */
export function DetailRouteView({navigation,bridge,controller,focused=true,stackDepth,holdForReader}:{navigation:Navigation;bridge:ReaderRouteBridge;controller?:DetailNavigation;focused?:boolean;stackDepth?:number;holdForReader?:()=>boolean}) {
 const snapshot=useSyncExternalStore(bridge.subscribe,bridge.getSnapshot,bridge.getSnapshot);
 useLayoutEffect(()=>navigation.addListener('beforeRemove',event=>{if(controller?.consumeRemoval(event.data?.action?.type))return;if(controller?.isLeaving()){event.preventDefault();return;}if(holdForReader?.()){event.preventDefault();return;}const current=bridge.getSnapshot();const depth=navigation.getState().routes.filter(route=>route.name==='Detail').length;if(current.active&&depth<=(current.depth??1)){event.preventDefault();current.onBack();}}),[navigation,bridge,controller,holdForReader]);
 return <>{focused&&(stackDepth===undefined||stackDepth===(snapshot.depth??1))?snapshot.content:null}</>;
}
