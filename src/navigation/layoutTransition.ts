/** 通知仍挂载的底层页面：导航动画结束后重新测量窗口坐标。 */
const listeners=new Set<()=>void>();
export function notifyLayoutTransition():void {for(const listener of listeners)listener();}
export function subscribeLayoutTransition(listener:()=>void):()=>void {listeners.add(listener);return()=>{listeners.delete(listener);};}
