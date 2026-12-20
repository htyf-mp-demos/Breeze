import type {S3Settings} from './s3Remote';

export type ReaderSyncDestination=
 |{type:'webdav';url:string;username:string;password:string}
 |{type:'s3';settings:S3Settings};

/** 恢复日志使用不包含凭据的远端身份；哈希实现由宿主注入。 */
export function readerSyncScope(destination:ReaderSyncDestination,sha256:(text:string)=>string):string {
 let identity:unknown[];
 if(destination.type==='webdav'){
  const url=new URL(destination.url.trim());
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||!destination.username.trim()||!destination.password)throw new Error('WebDAV 配置无效');
  identity=['webdav',url.toString().replace(/\/+$/,''),destination.username];
 }else{
  const settings=destination.settings,raw=settings.endpoint.trim();
  const url=new URL(/^https?:\/\//i.test(raw)?raw:`https://${raw}`);
  if(!raw||!url.hostname||url.username||url.password||url.search||url.hash||!settings.bucket.trim()||!settings.accessKey.trim()||!settings.secretKey)throw new Error('S3 配置无效');
  if(!/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(settings.bucket)||settings.bucket.includes('..'))throw new Error('S3 Bucket 名称无效');
  if(settings.port!==undefined&&(!Number.isInteger(settings.port)||settings.port<0||settings.port>65535))throw new Error('S3 端口无效');
  const port=settings.port&&settings.port>0?String(settings.port):url.port;
  identity=['s3',settings.useSSL?'https':'http',url.hostname,port,settings.pathStyle,settings.bucket,settings.accessKey];
 }
 const hash=sha256(JSON.stringify(identity));
 if(!/^[0-9a-f]{64}$/.test(hash))throw new Error('同步远端标识生成失败');
 return `reader-sync-v1:${hash}`;
}
