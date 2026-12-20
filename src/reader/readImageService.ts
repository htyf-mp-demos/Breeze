import {ImageEmptyError, ImageHttpError, ImageNotFoundError, type ImageResult} from './imageLoader';
import {normalizePluginId} from '../plugin/unifiedComicPlugin';
import type {AssetPathsInput} from './assetPaths';
import {DownloadCacheWriteError} from './readDownloadImage';
import type {AssetVersionLease} from '../storage/assetFiles';

export type ImageIdentity = Omit<AssetPathsInput, 'root' | 'encode'>;
export interface ReadImageStore {
  find(identity: ImageIdentity): Promise<{path: string} | null>;
  findForDownload?(identity: ImageIdentity,skipLegacy?:boolean): Promise<{path: string} | null>;
  writeCache(identity: ImageIdentity, bytes: Uint8Array): Promise<string>;
  removeCache?(identity:ImageIdentity,path:string,expectedVersion?:number):Promise<boolean>;
  watchCacheVersion?(path:string):AssetVersionLease;
}
export interface ReadImagePlugin {
  call(path: string, args: unknown[]): Promise<unknown>;
  callImage(path: string, args: unknown[], options?: {signal?: AbortSignal; taskGroupKey?: string}): Promise<ImageResult>;
}
const JM_PLUGIN_ID = 'bf99008d-010b-4f17-ac7c-61a9b57dc3d9';
let nextImageGroup = 0;
function throwIfCancelled(signal?:AbortSignal):void {if(signal?.aborted)throw new Error('下载已取消');}

/** 只取消当前等待者；共享的类型探测和文件查询仍由其自身完成。 */
function waitForImageInput<T>(promise:Promise<T>,signal?:AbortSignal):Promise<T> {
  if(!signal)return promise;
  return new Promise<T>((resolve,reject)=>{
    const cancel=()=>{signal.removeEventListener('abort',cancel);reject(new Error('下载已取消'));};
    signal.addEventListener('abort',cancel,{once:true});
    if(signal.aborted)cancel();
    promise.then(value=>{signal.removeEventListener('abort',cancel);resolve(value);},error=>{signal.removeEventListener('abort',cancel);reject(error);});
  });
}

/** 在线阅读图片管线；JM 解码器必须返回可显示的完整图片文件。 */
export class ReadImageService {
  private jmResult?: Promise<boolean>;
  private resolvedJm?: boolean;
  private readonly inflight = new Map<string, {promise:Promise<string>;controller:AbortController;users:number}>();
  private readonly pluginId: string;
  private readonly plugin: ReadImagePlugin;
  private readonly store: ReadImageStore;
  private readonly decodeJm?: (bytes: Uint8Array, chapterId: string, url: string) => Promise<Uint8Array>;
  private readonly onJmDetected?:()=>void;
  private readonly knownJm:boolean;
  private readonly knownPlain:boolean;
  private readonly onPlainDetected?:()=>void;
  constructor(options: {pluginId: string; plugin: ReadImagePlugin; store: ReadImageStore; decodeJm?: (bytes: Uint8Array, chapterId: string, url: string) => Promise<Uint8Array>; onJmDetected?:()=>void;onPlainDetected?:()=>void;knownJm?:boolean;knownPlain?:boolean}) {
    this.pluginId = normalizePluginId(options.pluginId);
    if (!this.pluginId) throw new Error('getCachePicture missing pluginId');
    this.plugin = options.plugin; this.store = options.store; this.decodeJm = options.decodeJm; this.onJmDetected=options.onJmDetected;this.knownJm=options.knownJm===true;this.knownPlain=options.knownPlain===true;this.onPlainDetected=options.onPlainDetected;
  }

  /** 返回文件路径；相同请求共享任务，最后一个等待者取消后才取消共享任务。 */
  async get(input: {url: string; path: string; comicId: string; chapterId: string; storageChapterId?: string; isCover?: boolean; extern?: Record<string, unknown>; offlineOnly?: boolean; forDownload?:boolean; skipLegacy?:boolean; jmDecoded?:boolean; signal?:AbortSignal}): Promise<string> {
    throwIfCancelled(input.signal);
    if(input.offlineOnly&&input.extern?.downloadSkipped===true)return '404';
    if (!input.forDownload && input.url.includes('nopic-Male.gif')) return 'nopic-Male.gif';
    if (!input.path.trim()) return '404';
    const makeIdentity=(jmDecoded:boolean):ImageIdentity=>({from:this.pluginId,path:input.path,comicId:input.comicId,chapterId:input.chapterId,storageChapterId:input.storageChapterId,isCover:input.isCover??false,...(jmDecoded?{jmDecoded:true}:{})});
    const find=(identity:ImageIdentity)=>input.forDownload&&this.store.findForDownload?this.store.findForDownload(identity,input.skipLegacy):this.store.find(identity);
    // 已确认的解码类型或离线章节标记可以先查本地，避免图源探测阻塞现有图片。
    const knownType=input.isCover?false:input.offlineOnly&&input.jmDecoded!==undefined?input.jmDecoded:this.resolvedJm??(this.knownJm?true:this.knownPlain?false:undefined);
    let identity:ImageIdentity|undefined;
    if(knownType!==undefined){
      identity=makeIdentity(knownType);
      const existing=await waitForImageInput(find(identity),input.signal);
      throwIfCancelled(input.signal);
      if(existing)return existing.path;
      if(input.offlineOnly)throw new Error('本地图片不存在');
      if(!input.url)throw new Error('404');
    }
    const jmDecoded=!input.isCover&&await waitForImageInput(this.isJm(),input.signal);
    if(!identity||jmDecoded!==knownType){
      identity=makeIdentity(jmDecoded);
      const existing=await waitForImageInput(find(identity),input.signal);
      throwIfCancelled(input.signal);
      if(existing)return existing.path;
    }
    if(input.offlineOnly)throw new Error('本地图片不存在');
    if (!input.url) throw new Error('404');
    // 仅合并请求参数完全相同的任务；offlineOnly 在此之前已检查本地文件。
    const key=JSON.stringify([identity,input.url,input.extern ?? {},input.forDownload===true]);
    let task=this.inflight.get(key);
    if(!task){
      const controller=new AbortController();
      const promise=this.fetchAndCache(identity,{...input,signal:controller.signal});
      task={promise,controller,users:0};this.inflight.set(key,task);
      const current=task;
      void promise.then(()=>{if(this.inflight.get(key)===current)this.inflight.delete(key);},()=>{if(this.inflight.get(key)===current)this.inflight.delete(key);});
    }
    const current=task;current.users++;
    return new Promise<string>((resolve,reject)=>{
      let finished=false;
      const finish=()=>{if(finished)return false;finished=true;input.signal?.removeEventListener('abort',onAbort);current.users--;if(current.users===0&&this.inflight.get(key)===current){this.inflight.delete(key);current.controller.abort();}return true;};
      const onAbort=()=>{if(finish())reject(new Error('下载已取消'));};
      input.signal?.addEventListener('abort',onAbort,{once:true});
      if(input.signal?.aborted)onAbort();
      current.promise.then(value=>{if(finish())resolve(value);},error=>{if(finish())reject(error);});
    });
  }

  private async fetchAndCache(identity:ImageIdentity,input:{url:string;chapterId:string;extern?:Record<string,unknown>;forDownload?:boolean;signal?:AbortSignal}):Promise<string> {
    const bytes=await this.fetchBytes(identity,input);
    throwIfCancelled(input.signal);
    try{return await this.store.writeCache(identity, bytes);}
    catch(error){
      throwIfCancelled(input.signal);
      if(input.forDownload)throw new DownloadCacheWriteError(bytes,error);
      throw error;
    }
  }

  /** 缓存不可删除时，直接获取下载字节，避免复用受损缓存。 */
  async fetchDownloadBytes(input:{url:string;path:string;comicId:string;chapterId:string;storageChapterId?:string;extern?:Record<string,unknown>;jmDecoded:boolean;signal?:AbortSignal}):Promise<Uint8Array>{
    const identity:ImageIdentity={from:this.pluginId,path:input.path,comicId:input.comicId,chapterId:input.chapterId,storageChapterId:input.storageChapterId,isCover:false,...(input.jmDecoded?{jmDecoded:true}:{})};
    return this.fetchBytes(identity,{...input,forDownload:true});
  }

  private async fetchBytes(identity:ImageIdentity,input:{url:string;chapterId:string;extern?:Record<string,unknown>;forDownload?:boolean;signal?:AbortSignal}):Promise<Uint8Array> {
    const extern = {...input.extern};
    if (!input.forDownload && extern.priority == null) extern.priority = 0;
    throwIfCancelled(input.signal);
    const taskGroupKey=input.signal?`breeze-image-${++nextImageGroup}`:'';
    if(taskGroupKey)extern.taskGroupKey=taskGroupKey;
    const result = await this.plugin.callImage('fetchImageBytes', [{url: input.url, timeoutMs: 30000, extern,...(taskGroupKey?{taskGroupKey}:{})}],{signal:input.signal,taskGroupKey});
    throwIfCancelled(input.signal);
    if (result.statusCode === 404 || result.statusCode === 422) throw new ImageNotFoundError(result.statusCode, result.responseBodyLength);
    if (result.statusCode !== null && (result.statusCode < 200 || result.statusCode >= 300)) throw new ImageHttpError(`HTTP ${result.statusCode}`, result.statusCode, result.responseBodyLength);
    if (!result.bytes.length) throw new ImageEmptyError();
    let bytes = result.bytes;
    if (identity.jmDecoded) {
      if (!this.decodeJm) throw new Error('JM 图片解码器尚不可用');
      bytes = await this.decodeJm(bytes, input.chapterId, input.url);
      throwIfCancelled(input.signal);
      if (!bytes.length) throw new ImageEmptyError();
    }
    throwIfCancelled(input.signal);
    return bytes;
  }

  /** 显示解码失败后仅清除对应缓存；下载文件及其他位置由存储层保护。 */
  watchCacheVersion(path:string):AssetVersionLease|undefined{return this.store.watchCacheVersion?.(path);}
  async removeCorruptCache(input:{path:string;comicId:string;chapterId:string;storageChapterId?:string;isCover?:boolean;offlineOnly?:boolean;jmDecoded?:boolean},path:string,expectedVersion?:number):Promise<boolean>{
    if(!this.store.removeCache)return false;
    const jmDecoded=!input.isCover&&(input.offlineOnly&&input.jmDecoded!==undefined?input.jmDecoded:await this.isJm());
    return this.store.removeCache({from:this.pluginId,path:input.path,comicId:input.comicId,chapterId:input.chapterId,storageChapterId:input.storageChapterId,isCover:input.isCover ?? false,...(jmDecoded?{jmDecoded:true}:{})},path,expectedVersion);
  }

  isJm(): Promise<boolean> {
    if (this.pluginId === JM_PLUGIN_ID) return Promise.resolve(true);
    if(this.jmResult)return this.jmResult;
    const probe=Promise.resolve().then(()=>this.plugin.call('isJm',[{}])).then(value=>{if(value===true)this.onJmDetected?.();else this.onPlainDetected?.();return value===true;},()=>false).then(value=>{this.resolvedJm=value;return value;});
    this.jmResult=probe;
    return probe;
  }
}
