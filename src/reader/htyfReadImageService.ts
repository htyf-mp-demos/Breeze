import {findHtyfAsset, removeHtyfCache, writeHtyfAsset} from './htyfAssetStore';
import {ReadImageService, type ReadImagePlugin} from './readImageService';
import {decodeHtyfJmImage} from './htyfJmDecoder';
import {breezeStorage} from '../storage/storage';
import {JM_SOURCE_ID,knownJmSource,rememberJmSource} from './imageRevision';
import {isKnownPlainImageSource,jmImageIdentity,plainImageIdentity,rememberImageType,resolveImageTypeHints} from './plainImageIdentity';
import {PluginRegistry} from '../plugin/pluginRegistry';
import {getBuiltinBundle} from '../plugin/builtinPlugins';
import {htyfAssetFiles} from '../storage/htyfAssetFiles';

/** 为 HTYF 宿主目录绑定阅读图片服务，默认使用宿主 Skia 解码 JM。 */
export function createHtyfReadImageService(options: {pluginId: string; plugin: ReadImagePlugin; roots: {download: string; cache: string}; decodeJm?: (bytes: Uint8Array, chapterId: string, url: string) => Promise<Uint8Array>;pluginBundle?:string;probeIsAuthoritative?:boolean}) {
  const installed=new PluginRegistry(breezeStorage).get(options.pluginId);
  const bundle=options.pluginBundle??(installed?.enabled?installed.bundle:getBuiltinBundle(options.pluginId));
  const plainIdentity=options.probeIsAuthoritative===false?null:plainImageIdentity(options.pluginId,bundle);
  const jmIdentity=options.probeIsAuthoritative===false?null:jmImageIdentity(options.pluginId,bundle);
  const knownJm=options.pluginId.trim()===JM_SOURCE_ID||(options.probeIsAuthoritative===false?knownJmSource(breezeStorage,options.pluginId):isKnownPlainImageSource(breezeStorage,jmIdentity));
  const hints=options.pluginId.trim()===JM_SOURCE_ID?{knownJm:true,knownPlain:false}:resolveImageTypeHints(knownJm,isKnownPlainImageSource(breezeStorage,plainIdentity));
  return new ReadImageService({...options,...hints,onPlainDetected:()=>{if(options.probeIsAuthoritative!==false)rememberImageType(breezeStorage,options.pluginId,bundle,false);},onJmDetected:()=>{if(options.probeIsAuthoritative!==false){rememberJmSource(breezeStorage,options.pluginId);rememberImageType(breezeStorage,options.pluginId,bundle,true);}}, decodeJm: options.decodeJm ?? decodeHtyfJmImage, store: {
    find: identity => findHtyfAsset(identity, options.roots),
    findForDownload: (identity,skipLegacy) => findHtyfAsset(identity, options.roots, true,skipLegacy),
    writeCache: (identity, bytes) => writeHtyfAsset(identity, options.roots.cache, bytes),
    watchCacheVersion: path => htyfAssetFiles.watchVersion(path),
    removeCache: (identity,path,version) => removeHtyfCache(identity,options.roots.cache,path,version),
  }});
}
