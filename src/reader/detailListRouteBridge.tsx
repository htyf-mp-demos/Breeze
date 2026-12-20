import React,{useLayoutEffect,useSyncExternalStore} from 'react';
import type {DetailListNavigation} from './detailListNavigation';

/** 每个列表路由持有自己的内容，父列表被覆盖时仍保持挂载。 */
export interface DetailListSnapshot {contents:ReadonlyMap<number,React.ReactNode>;activeId:number|null;onBack:()=>void;beforeRemove?:()=>boolean}
const empty:DetailListSnapshot={contents:new Map(),activeId:null,onBack:()=>{}};
export class DetailListRouteBridge {
 private snapshot:DetailListSnapshot=empty;
 private listeners=new Set<()=>void>();
 getSnapshot=()=>this.snapshot;
 subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>this.listeners.delete(listener);};
 publish(snapshot:DetailListSnapshot){this.snapshot=snapshot;for(const listener of this.listeners)listener();}
 clear(){this.publish(empty);}
}

type Navigation={addListener:(name:'beforeRemove',callback:(event:{preventDefault:()=>void;data?:{action?:{type:string}}})=>void)=>()=>void};
/** 系统返回先恢复列表所属详情，再由导航器移除已退出的列表。 */
export function DetailListRouteView({bridge,navigation,id,controller}:{bridge:DetailListRouteBridge;navigation:Navigation;id:number;controller?:DetailListNavigation}){
 const snapshot=useSyncExternalStore(bridge.subscribe,bridge.getSnapshot,bridge.getSnapshot);
 useLayoutEffect(()=>navigation.addListener('beforeRemove',event=>{if(controller?.consumeRemoval(id,event.data?.action?.type))return;if(controller?.isRemoving(id)){event.preventDefault();return;}const current=bridge.getSnapshot();if(current.beforeRemove?.()){event.preventDefault();return;}if(current.activeId===id){event.preventDefault();current.onBack();}}),[bridge,navigation,id,controller]);
 return <>{snapshot.contents.get(id)??null}</>;
}
