import type {SyncSettings} from './syncSettings';
import {syncDestination} from './syncSettings';
import type {ReaderSyncDestination} from './readerSyncScope';

/** 前台定期同步；后台定时由宿主生命周期决定。 */
export class AutoReaderSync {
 private running=false;private stopped=false;
 constructor(private readonly read:()=>SyncSettings,private readonly sync:(destination:ReaderSyncDestination)=>Promise<unknown>,private readonly onError:(error:unknown)=>void){}
 /** 测试并保存后允许单次同步，仍执行配置校验和并发保护。 */
 async tick(force=false):Promise<void>{
  if(this.stopped||this.running)return;
  let settings:SyncSettings;try{settings=this.read();}catch(error){if(!this.stopped)this.onError(error);return;}
  if((!force&&!settings.autoSync)||settings.type==='none')return;
  if(settings.type==='webdav'&&(!settings.webdav.url.trim()||!settings.webdav.username.trim()||!settings.webdav.password))return;
  if(settings.type==='s3'&&(!settings.s3.endpoint.trim()||!settings.s3.bucket.trim()||!settings.s3.accessKey.trim()||!settings.s3.secretKey))return;
  this.running=true;
  try{await this.sync(syncDestination(settings));}catch(error){if(!this.stopped)this.onError(error);}finally{this.running=false;}
 }
 stop():void{this.stopped=true;}
}
