/** 取消等待但不取消底层共享请求；迟到的结果或错误均被消费。 */
export function waitForDownload<T>(task:Promise<T>,signal?:AbortSignal):Promise<T>{
  if(!signal)return task;
  if(signal.aborted){void task.catch(()=>{});return Promise.reject(new Error('下载已取消'));}
  return new Promise<T>((resolve,reject)=>{
    let settled=false;
    const cleanup=()=>signal.removeEventListener('abort',onAbort);
    const onAbort=()=>{if(settled)return;settled=true;cleanup();reject(new Error('下载已取消'));};
    signal.addEventListener('abort',onAbort,{once:true});
    task.then(value=>{if(settled)return;settled=true;cleanup();resolve(value);},error=>{if(settled)return;settled=true;cleanup();reject(error);});
  });
}
