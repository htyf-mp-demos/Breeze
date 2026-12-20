import {Buffer} from 'buffer/';
import {XXH3_128} from '../vendor/xxh3-ts/xxh3';

/** 与 Rust encode_path 一致：UTF-8 的 XXH3-128 无符号十进制，加 f_ 前缀。 */
export function encodeAssetPath(value: string): string {
  return `f_${XXH3_128(Buffer.from(value, 'utf8')).toString(10)}`;
}
