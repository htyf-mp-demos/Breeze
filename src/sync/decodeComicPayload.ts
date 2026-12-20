import {Buffer} from 'buffer';
import decompress from '../../vendor/brotli/decompress';

/** 源 `comic_sync_core.dart` 中固定的 AES-256-CTR 格式常量。 */
const key=Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN','utf8');
const iv=Buffer.from('7qFwTxwH&iyuw35f','utf8');
export type AesCtrDecrypt=(data:Uint8Array,key:Uint8Array,iv:Uint8Array)=>Uint8Array;

/** 解密再解压源端漫画数据；调用方负责 JSON 校验，不能直接用于云端写入。 */
export function decodeComicPayload(data:Uint8Array,decrypt:AesCtrDecrypt):Uint8Array {
  const compressed=decrypt(data,key,iv);
  return decompress(compressed);
}
