import React,{useLayoutEffect,useSyncExternalStore} from 'react';
import type {ReaderRouteBridge} from './readerRouteBridge';
import type {ReaderNavigation} from './readerNavigation';

type Navigation={addListener:(name:'beforeRemove',callback:(event:{preventDefault:()=>void;data?:{action?:{type:string}}})=>void)=>()=>void};

export function ReaderRouteView({navigation,bridge,controller}:{navigation:Navigation;bridge:ReaderRouteBridge;controller:ReaderNavigation}){
 const snapshot=useSyncExternalStore(bridge.subscribe,bridge.getSnapshot,bridge.getSnapshot);
 useLayoutEffect(()=>navigation.addListener('beforeRemove',event=>{const current=bridge.getSnapshot();controller.beforeRemove(event,current.active,current.onBack);}),[navigation,bridge,controller]);
 return <>{snapshot.content}</>;
}
