import type React from 'react';

/** `beforeRemove` 返回 true 时先处理页面内状态并阻止本次出栈。 */
export interface ReaderRouteSnapshot {content:React.ReactNode;active:boolean;onBack:()=>void;depth?:number;beforeRemove?:()=>boolean}
const empty:ReaderRouteSnapshot={content:null,active:false,onBack:()=>{}};
/** 阅读状态留在原有控制器内，导航页面订阅其最新渲染和返回回调。 */
export class ReaderRouteBridge {
 private value:ReaderRouteSnapshot=empty;
 private listeners=new Set<()=>void>();
 getSnapshot=()=>this.value;
 subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>this.listeners.delete(listener);};
 publish(value:ReaderRouteSnapshot){this.value=value;for(const listener of this.listeners)listener();}
 clear(){this.publish(empty);}
}
