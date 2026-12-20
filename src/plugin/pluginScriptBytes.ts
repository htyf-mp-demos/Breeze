import {Buffer} from 'buffer';
import decompress from '../../vendor/brotli/decompress';

const limit=8*1024*1024;
/** 解压上限与脚本注册上限一致，避免压缩包无限膨胀。 */
export function decodePluginScriptBytes(bytes:Uint8Array,compressed:boolean):string {
  if(bytes.length>limit)throw new Error('图源文件超过 8 MiB');
  let result:Uint8Array=bytes;
  if(compressed){
    try{result=decompress(bytes,limit);if(!result.length)throw new Error('empty');}catch{throw new Error('插件文件解压失败，可能已损坏或不是有效的压缩包');}
  }
  return Buffer.from(result).toString('utf8');
}
/** 源端对未知扩展名先尝试压缩包，再回退到包含 getInfo 的脚本。 */
export function decodeLocalPluginScript(bytes:Uint8Array,name:string):string {
  const lower=name.toLowerCase();
  if(lower.endsWith('.br'))return decodePluginScriptBytes(bytes,true);
  if(lower.endsWith('.js')||lower.endsWith('.cjs'))return decodePluginScriptBytes(bytes,false);
  let script:string;
  try{script=decodePluginScriptBytes(bytes,true);}catch{script=decodePluginScriptBytes(bytes,false);}
  if(!script.trim()||!script.includes('getInfo'))throw new Error(`不支持的图源文件类型：${name}`);
  return script;
}
