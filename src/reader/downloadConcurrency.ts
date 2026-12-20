import type {ComicPluginRuntime} from '../plugin/unifiedComicPlugin';
import {waitForDownload} from './downloadCancellation';

const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
/** 源端优先读取图源并发配置；无效、缺失或失败时使用 5。 */
export async function resolveDownloadConcurrency(plugin:ComicPluginRuntime,signal?:AbortSignal):Promise<number> {
  if(signal?.aborted)throw new Error('下载已取消');
  try {
    const response=object(await waitForDownload(plugin.call('getDownloadConcurrency',[{extern:{}}]),signal)),nested=object(response.data);
    const raw=response.concurrency??response.value??nested.concurrency??nested.value;
    const text=String(raw??'').trim(),match=/^([+-]?)(?:0[xX]([0-9a-fA-F]+)|(\d+))$/.exec(text);if(!match)return 5;
    // Dart 原生 int.tryParse 支持 64 位十进制及带符号十六进制。
    const hex=match[2]!==undefined,digits=(hex?match[2]:match[3]).replace(/^0+/,'')||'0';
    if(digits.length>(hex?16:19))return 5;
    const magnitude=BigInt(hex?`0x${digits}`:digits);
    if(hex&&magnitude>18446744073709551615n)return 5;
    let value=match[1]==='-'?-magnitude:magnitude;
    if(hex){if(value>9223372036854775807n)value-=18446744073709551616n;else if(value< -9223372036854775808n)value+=18446744073709551616n;}
    else if(value< -9223372036854775808n||value>9223372036854775807n)return 5;
    return value<1n?1:value>32n?32:Number(value);
  } catch(error){if(signal?.aborted)throw error;return 5;}
}
