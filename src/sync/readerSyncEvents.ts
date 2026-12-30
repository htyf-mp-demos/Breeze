const settingsListeners=new Set<()=>void>();
export function subscribeSettingsRestore(listener:()=>void):()=>void{settingsListeners.add(listener);return()=>{settingsListeners.delete(listener);};}
export function notifySettingsRestore():void{for(const listener of settingsListeners){try{listener();}catch{/* Already committed. */}}}
const sourceListeners=new Set<()=>void>();
export function subscribeSourceRestore(listener:()=>void):()=>void{sourceListeners.add(listener);return()=>{sourceListeners.delete(listener);};}
export function notifySourceRestore():void{for(const listener of sourceListeners){try{listener();}catch{/* The transaction is already durable. */}}}
const listeners=new Set<()=>void>();
export function subscribeReaderSync(listener:()=>void):()=>void{listeners.add(listener);return()=>{listeners.delete(listener);};}
export function notifyReaderSync():void{for(const listener of listeners){try{listener();}catch{/* 刷新失败不改变同步提交结果。 */}}}
const requests=new Set<(force:boolean)=>void>();
export function subscribeAutoSyncRequest(listener:(force:boolean)=>void):()=>void{requests.add(listener);return()=>{requests.delete(listener);};}
/** 保存成功对应 NoticeSync(force: true)，不改变用户的定时同步偏好。 */
export function requestAutoSync(force=false):void{for(const listener of requests)listener(force);}
