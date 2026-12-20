/** 图源初始化不阻塞本地书库；其他正在执行的页面操作仍保持互斥。 */
export function sourceLoadingPolicy(screen:string,operationBusy:boolean,sourceLoading:boolean,pendingOfflineAction=false){
  return {localDisabled:operationBusy||pendingOfflineAction,sourceDisabled:operationBusy||sourceLoading,showLoading:operationBusy||(screen==='search'&&sourceLoading)};
}
