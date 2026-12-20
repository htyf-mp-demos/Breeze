import type {MainTab} from './MainNavigation';
import type {ShelfTab} from '../reader/ShelfTabs';

/** 将主页面映射到主标签和可选书架子标签。 */
export function tabTargetForScreen(screen:string):{main:MainTab;shelf?:ShelfTab}|null {
 if(screen==='home'||screen==='discover'||screen==='more')return {main:screen};
 if(screen==='cloudFavorites')return {main:'cloud'};
 if(screen==='favorites'||screen==='history'||screen==='downloads')return {main:'shelf',shelf:screen};
 return null;
}

/** 让标签栏以外的入口向已挂载的 TabRouter 发起跳转。 */
export class TabNavigationBridge {
 private handler:((name:string)=>boolean)|null=null;

 bind(handler:(name:string)=>boolean):()=>void {
  this.handler=handler;
  return ()=>{if(this.handler===handler)this.handler=null;};
 }

 jump(name:string):boolean {return this.handler?.(name)??false;}
}
