const listeners=new Set<()=>void>();
export function subscribeReaderSync(listener:()=>void):()=>void{listeners.add(listener);return()=>{listeners.delete(listener);};}
export function notifyReaderSync():void{for(const listener of listeners){try{listener();}catch{/* 刷新失败不改变同步提交结果。 */}}}
const requests=new Set<()=>void>();
export function subscribeAutoSyncRequest(listener:()=>void):()=>void{requests.add(listener);return()=>{requests.delete(listener);};}
export function requestAutoSync():void{for(const listener of requests)listener();}
