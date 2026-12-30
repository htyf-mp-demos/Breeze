import {NativeModules, TurboModuleRegistry} from 'react-native';
import {getLocales,getTimeZone} from 'react-native-localize';
import {createDartToolRoutes} from './dartToolRoutes';
import jssdk from '@htyf-mp/js-sdk';
import {breezeStorage} from '../storage/storage';
import {resolveDebugBundle} from './pluginDebug';
import {PluginCache} from './cacheRoutes';
import {getNativeSandbox} from './nativeSandbox';
import {quickCryptoBackend} from './quickCryptoBackend';
import {openPluginRuntime} from './openPluginRuntime';
import {normalizePluginId, UnifiedComicPlugin} from './unifiedComicPlugin';
import {getBuiltinBundle} from './builtinPlugins';
import {htyfImageCropRoute} from './htyfImageCrop';

// 源端缓存按运行时身份跨实例共享；应用生命周期内复用此实例。
const cache = new PluginCache();
export function clearPluginCache(id:string){cache.clearPlugin(id);}
// 当前迁移基线对应源 pubspec.yaml 的 Breeze 应用版本，不是宿主或小程序版本。
const hostRoutes=new Map(createDartToolRoutes({appVersion:'3.1.5',locales:getLocales,timeZone:getTimeZone,offsetMinutes:()=>-new Date().getTimezoneOffset(),showToast:async options=>{await jssdk.showToast(options);}}));
hostRoutes.set('image.crop_by_regions',htyfImageCropRoute);

/** 使用 HTYF 宿主、Breeze MMKV 和运行时 polyfill 初始化图源。 */
export function openHtyfPluginRuntime(pluginId: string, bundle: string,signal?:AbortSignal) {
  // 与宿主 quickjs-sandbox 包一致：调用模块以安装 JSI 全局绑定。
  const module = NativeModules.QuickjsSandbox ?? TurboModuleRegistry.get('QuickjsSandbox');
  if (module && typeof module.multiply === 'function') module.multiply(1, 1);
  return openPluginRuntime({sandbox: getNativeSandbox(), pluginId, bundle, storage: breezeStorage, cache, crypto: quickCryptoBackend,hostRoutes,signal});
}

/** 创建统一漫画接口；调用方离开图源时负责释放对应运行时。 */
export async function openHtyfComicPlugin(pluginId: string, bundle: string,signal?:AbortSignal) {
  const id = normalizePluginId(pluginId);
  if (!id) throw new Error('callUnifiedComicPlugin missing valid plugin identity');
  const script=await resolveDebugBundle({id,bundle,signal,storage:breezeStorage,inspect:inspectHtyfPlugin,report:error=>console.warn('调试脚本加载失败，回退本地插件',id,error)});
  if(signal?.aborted)throw Error('图源初始化已取消');
  const runtime = await openHtyfPluginRuntime(id, script,signal);
  return {plugin: new UnifiedComicPlugin(id, runtime), imagePlugin: runtime, bundle, dispose: () => runtime.dispose()};
}

/** 初始化内置图源；外部安装图源仍由调用方提供其独立 bundle。 */
export function openHtyfBuiltinPlugin(pluginId: string,signal?:AbortSignal) {
  const bundle = getBuiltinBundle(pluginId);
  if (!bundle) throw new Error('未找到内置图源');
  return openHtyfComicPlugin(pluginId, bundle,signal);
}


/** 隔离读取 getInfo，不执行 init 或写入用户图源配置。 */
export async function inspectDiscoverPlugin(bundle:string,signal?:AbortSignal,id?:string){
  if(!id)return inspectHtyfPlugin(bundle,signal);
  let debugInfo:unknown;
  const script=await resolveDebugBundle({id,storage:breezeStorage,bundle,signal,timeoutMs:3000,
    inspect:async(code,abort)=>{debugInfo=await inspectHtyfPlugin(code,abort);return debugInfo;},
    report:error=>console.warn('调试信息加载失败，回退本地插件',id,error)});
  if(signal?.aborted)throw Error('图源信息读取已取消');
  return script!==bundle?debugInfo:inspectHtyfPlugin(bundle,signal);
}
export async function inspectHtyfPlugin(bundle:string,signal?:AbortSignal):Promise<unknown> {
  const module = NativeModules.QuickjsSandbox ?? TurboModuleRegistry.get('QuickjsSandbox');
  if (module && typeof module.multiply === 'function') module.multiply(1,1);
  const temp=new Map<string,string>();
  const runtime=await openPluginRuntime({sandbox:getNativeSandbox(),pluginId:'__install_inspection__',bundle,storage:{getString:key=>temp.get(key),set:(key,value)=>{temp.set(key,value);}},cache:new PluginCache(),crypto:quickCryptoBackend,hostRoutes,initialize:false,signal});
  const abort=()=>runtime.dispose();signal?.addEventListener('abort',abort,{once:true});
  try{if(signal?.aborted)throw new Error('图源信息读取已取消');return await runtime.call('getInfo',[{}]);}finally{signal?.removeEventListener('abort',abort);runtime.dispose();}
}
