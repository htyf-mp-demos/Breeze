/** 登录完成后需要恢复或重试的页面类型。 */
export type LoginOrigin='home'|'cloudFavorites'|'detailList'|'discoverList'|'pluginSettings'|'pluginManager'|'pluginCloud'|'other';

/** 取实际根路由作为来源，避免被其下方仍保留的主页面状态覆盖。 */
export function pluginLoginOrigin(route:string|undefined,screen:string):LoginOrigin {
 if(route==='PluginSettings')return 'pluginSettings';
 if(route==='PluginManager')return 'pluginManager';
 if(route==='PluginCloud')return 'pluginCloud';
 if(route==='DiscoverList')return 'discoverList';
 if(screen==='home'||screen==='cloudFavorites'||screen==='detailList')return screen;
 return 'other';
}

/** 恢复原页面并按来源重试；设置加载必须在登录页移除后开始。 */
export function finishPluginLogin(origin:LoginOrigin,actions:{back:()=>void;home:()=>void;cloud:()=>void;detailList:()=>void;discoverList:()=>void;settings:()=>void}):void {
 if(origin==='home')actions.home();
 if(origin==='cloudFavorites')actions.cloud();
 if(origin==='detailList')actions.detailList();
 if(origin==='discoverList')actions.discoverList();
 actions.back();
 if(origin==='pluginSettings')actions.settings();
}

/** 仅完成当前滑块请求，先清除同步引用，再唤醒等待登录的异步任务。 */
export function resolveLoginSlider<T extends {resolve:(value:string|null)=>void}>(ref:{current:T|null},request:T,value:string|null):boolean {
 if(ref.current!==request)return false;
 ref.current=null;
 request.resolve(value);
 return true;
}

/** 取消当前滑块请求；没有待处理请求时返回 false。 */
export function cancelLoginSlider<T extends {resolve:(value:string|null)=>void}>(ref:{current:T|null}):boolean {
 const request=ref.current;
 return request?resolveLoginSlider(ref,request,null):false;
}
