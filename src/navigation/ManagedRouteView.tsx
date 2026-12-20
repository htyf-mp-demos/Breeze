import React,{useLayoutEffect,useSyncExternalStore} from 'react';
import type {ReaderRouteBridge} from '../reader/readerRouteBridge';

type Navigation={addListener:(name:'beforeRemove',callback:(event:{preventDefault:()=>void;data?:{action?:{type:string}}})=>void)=>()=>void};

/**
 * 订阅长期运行的图源控制器所提供的页面内容。
 * 页面从导航栈移除时，控制器负责使正在进行的请求失效；覆盖页面不会触发清理。
 */
export function ManagedRouteView({bridge,navigation,focused=true,removalControl}:{bridge:ReaderRouteBridge;navigation:Navigation;focused?:boolean;removalControl?:(actionType?:string)=>'allow'|'block'|'delegate'}){
 const snapshot=useSyncExternalStore(bridge.subscribe,bridge.getSnapshot,bridge.getSnapshot);
 useLayoutEffect(()=>navigation.addListener('beforeRemove',event=>{if(!focused)return;const current=bridge.getSnapshot(),decision=removalControl?.(event.data?.action?.type);if(decision==='block'){event.preventDefault();return;}if(decision!=='allow'&&current.beforeRemove?.()){event.preventDefault();return;}current.onBack();}),[bridge,navigation,focused,removalControl]);
 return <>{focused?snapshot.content:null}</>;
}
