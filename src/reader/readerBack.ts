/** 根搜索页交给宿主返回；下载详情动作等待期间必须由应用取消。 */
export function shouldHandleReaderBack(screen:string,searchOrigin:string|null,pendingOfflineAction:boolean,searchResultFromInput=false):boolean {
  return screen!=='search'||!!searchOrigin||pendingOfflineAction||searchResultFromInput;
}
