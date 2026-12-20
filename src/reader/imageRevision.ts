/** 旧版将存储哈希误传给 JM 解码器，旧页面缓存/下载不能作为已校验结果复用。 */
export const JM_SOURCE_ID='bf99008d-010b-4f17-ac7c-61a9b57dc3d9';
export const CURRENT_IMAGE_REVISION=2;
export type OfflineImageKind='jm'|'plain';
export function needsImageRefresh(source:string,revision?:number,isJm=false,jmDecoded?:boolean,imageKind?:OfflineImageKind):boolean {
  const builtin=source.trim()===JM_SOURCE_ID;
  const jm=builtin||imageKind==='jm'||(imageKind==null&&(jmDecoded===true||isJm));
  return jm&&(revision!==CURRENT_IMAGE_REVISION||(!builtin&&jmDecoded!==true&&imageKind!=='jm'));
}

/** 仅保存已确认的类型，离线时可识别此前发现的自定义 JM 图源。 */
export function knownJmSource(storage:{getString(key:string):string|undefined},source:string):boolean {
  return source.trim()===JM_SOURCE_ID||storage.getString('reader:jm-source:'+source.trim())==='true';
}
export function rememberJmSource(storage:{set(key:string,value:string):void},source:string):void {
  storage.set('reader:jm-source:'+source.trim(),'true');
}
