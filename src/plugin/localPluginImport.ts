import jssdk from '@htyf-mp/js-sdk';
import {keepLocalCopy} from '@react-native-documents/picker';
import * as RNFS from '@dr.pogodin/react-native-fs';
import {Buffer} from 'buffer';
import {decodeLocalPluginScript} from './pluginScriptBytes';
import {installPluginScript, type PluginRegistry,type PluginReplacement} from './pluginRegistry';

/** 将选择器 URI 复制到缓存目录后读取；仅清理由本次导入创建的临时副本。 */
export async function importLocalPlugin(options:PluginReplacement & {registry:PluginRegistry;inspect:(bundle:string)=>Promise<unknown>;builtinIds:readonly string[]}) {
  const [file]=await jssdk.pickDocument({allowMultiSelection:false});if(!file)return null;
  if(file.size!=null&&file.size>8*1024*1024)throw new Error('图源文件超过 8 MiB');
  const name=`breeze-plugin-import-${Date.now()}-${Math.floor(Math.random()*1000000)}.js`;
  const [result]=await keepLocalCopy({destination:'cachesDirectory',files:[{uri:file.uri,fileName:name}]});
  if(result.status!=='success')throw new Error(`读取图源文件失败：${result.copyError}`);
  const local=decodeURIComponent(result.localUri.replace(/^file:\/\//,''));
  try{
    if((await RNFS.stat(local)).size>8*1024*1024)throw new Error('图源文件超过 8 MiB');
    const bytes=Buffer.from(await RNFS.readFile(local,'base64'),'base64');
    const bundle=decodeLocalPluginScript(bytes,file.name);
    return await installPluginScript({...options,bundle,sourceUrl:''});
  }finally{
    const root=RNFS.CachesDirectoryPath.replace(/\/+$/,'');
    if(local===`${root}/${name}`)try{await RNFS.unlink(local);}catch{/* 不掩盖导入结果。 */}
  }
}
