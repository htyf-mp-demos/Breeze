import {encodeAssetPath} from './encodeAssetPath';

// 章节下载可能连续创建服务；只保留最近一个脚本的指纹，避免重复扫描大脚本。
let lastBundle='',lastFingerprint='';
/** 把确认过的普通图片类型绑定到脚本内容，图源更新后不复用旧判断。 */
export function plainImageIdentity(source:string,bundle:string):{key:string;fingerprint:string}|null {
  const id=source.trim();if(!id||!bundle)return null;
  if(bundle!==lastBundle){lastBundle=bundle;lastFingerprint=encodeAssetPath(bundle);}
  return {key:`reader:plain-image-source:${id}`,fingerprint:lastFingerprint};
}
export function isKnownPlainImageSource(storage:{getString(key:string):string|undefined},identity:{key:string;fingerprint:string}|null):boolean {
  return !!identity&&storage.getString(identity.key)===identity.fingerprint;
}
export function rememberPlainImageSource(storage:{set(key:string,value:string):void},identity:{key:string;fingerprint:string}|null):void {
  if(identity)storage.set(identity.key,identity.fingerprint);
}

/** JM 类型也与脚本绑定；旧的按图源 ID 保存的标记仅用于离线兼容。 */
export function jmImageIdentity(source:string,bundle:string):{key:string;fingerprint:string}|null {
  const identity=plainImageIdentity(source,bundle);
  return identity?{key:`reader:jm-image-source:${source.trim()}`,fingerprint:identity.fingerprint}:null;
}

/** 成功探测后只保留同一图源当前脚本的一个在线类型标记。 */
export function rememberImageType(storage:{set(key:string,value:string):void},source:string,bundle:string,jm:boolean):void {
  const plain=plainImageIdentity(source,bundle),encoded=jmImageIdentity(source,bundle);
  if(!plain||!encoded)return;
  storage.set((jm?plain:encoded).key,'');
  storage.set((jm?encoded:plain).key,plain.fingerprint);
}

/** 旧版本可能同时留下相反标记；冲突时不能据此选择本地图片。 */
export function resolveImageTypeHints(jm:boolean,plain:boolean):{knownJm:boolean;knownPlain:boolean} {
  return jm&&plain?{knownJm:false,knownPlain:false}:{knownJm:jm,knownPlain:plain};
}
