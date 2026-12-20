import React,{useLayoutEffect,useSyncExternalStore} from 'react';

/** 每个功能页对应自己的导航路由和内容，覆盖时保持挂载。 */
export interface DiscoverFunctionSnapshot {contents:ReadonlyMap<number,React.ReactNode>;onRemove:(id:number)=>void}
const empty:DiscoverFunctionSnapshot={contents:new Map(),onRemove:()=>{}};
export class DiscoverFunctionRouteBridge {
 private snapshot:DiscoverFunctionSnapshot=empty;
 private listeners=new Set<()=>void>();
 getSnapshot=()=>this.snapshot;
 subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>this.listeners.delete(listener);};
 publish(snapshot:DiscoverFunctionSnapshot){this.snapshot=snapshot;for(const listener of this.listeners)listener();}
 clear(){this.publish(empty);}
}
type Navigation={addListener:(name:'beforeRemove',callback:()=>void)=>()=>void};
export function DiscoverFunctionRouteView({bridge,navigation,id}:{bridge:DiscoverFunctionRouteBridge;navigation:Navigation;id:number}){
 const snapshot=useSyncExternalStore(bridge.subscribe,bridge.getSnapshot,bridge.getSnapshot);
 useLayoutEffect(()=>navigation.addListener('beforeRemove',()=>bridge.getSnapshot().onRemove(id)),[bridge,navigation,id]);
 return <>{snapshot.contents.get(id)??null}</>;
}
