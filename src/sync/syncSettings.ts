import type {BatchStorage} from './recoverableBatch';
import type {ReaderSyncDestination} from './readerSyncScope';

export type SyncSettings={type:'none'|'webdav'|'s3';autoSync:boolean;webdav:{url:string;username:string;password:string};s3:{endpoint:string;port:string;bucket:string;accessKey:string;secretKey:string;region:string;useSSL:boolean;pathStyle:boolean}};
const key='reader:sync:settings:v1';
export const defaultSyncSettings=():SyncSettings=>({type:'none',autoSync:true,webdav:{url:'',username:'',password:''},s3:{endpoint:'',port:'',bucket:'',accessKey:'',secretKey:'',region:'',useSSL:true,pathStyle:true}});
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const string=(value:unknown)=>typeof value==='string'?value:'';

/** 读取历史设置并忽略无法识别的字段，保留两种服务各自的配置。 */
export function readSyncSettings(storage:BatchStorage):SyncSettings {
 const raw=storage.getString(key);if(!raw)return defaultSyncSettings();
 let value:unknown;try{value=JSON.parse(raw);}catch{return defaultSyncSettings();}
 const data=object(value),webdav=object(data.webdav),s3=object(data.s3);
 return {type:data.type==='webdav'||data.type==='s3'?data.type:'none',autoSync:typeof data.autoSync==='boolean'?data.autoSync:true,webdav:{url:string(webdav.url),username:string(webdav.username),password:string(webdav.password)},s3:{endpoint:string(s3.endpoint),port:string(s3.port),bucket:string(s3.bucket),accessKey:string(s3.accessKey),secretKey:string(s3.secretKey),region:string(s3.region),useSSL:typeof s3.useSSL==='boolean'?s3.useSSL:true,pathStyle:typeof s3.pathStyle==='boolean'?s3.pathStyle:true}};
}
export function saveSyncSettings(storage:BatchStorage,settings:SyncSettings):void {storage.set(key,JSON.stringify(settings));}
/** 原版只在当前服务的必要配置完整时展示同步操作。 */
export function isSyncConfigured(settings:SyncSettings):boolean {
 if(settings.type==='webdav')return !!settings.webdav.url.trim()&&!!settings.webdav.username.trim()&&!!settings.webdav.password;
 if(settings.type==='s3')return !!settings.s3.endpoint.trim()&&!!settings.s3.accessKey.trim()&&!!settings.s3.secretKey&&!!settings.s3.bucket.trim();
 return false;
}
export function syncDestination(settings:SyncSettings):ReaderSyncDestination {
 if(settings.type==='none')throw new Error('请先选择同步服务');
 if(settings.type==='webdav')return {type:'webdav',...settings.webdav};
 const portText=settings.s3.port.trim();if(portText&&!/^\d+$/.test(portText))throw new Error('S3 端口无效');
 return {type:'s3',settings:{...settings.s3,port:portText?Number(portText):undefined}};
}
