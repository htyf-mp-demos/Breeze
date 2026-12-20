import {Buffer} from 'buffer';
// 供应商编码器移除了依赖函数源码格式的无效初始化检查，以兼容 Hermes。
import encoder from '../../vendor/brotli/build/encode';

const key=Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN','utf8');
const iv=Buffer.from('7qFwTxwH&iyuw35f','utf8');
export type AesCtrEncrypt=(data:Uint8Array,key:Uint8Array,iv:Uint8Array)=>Uint8Array;

/** 使用源端相同质量与窗口参数；输出可解码但不保证与流式压缩字节相同。 */
export function encodeComicPayload(data:Uint8Array,encrypt:AesCtrEncrypt):Uint8Array {
  const capacity=data.length+Math.ceil(data.length/4)+1024;
  const input=encoder._malloc(Math.max(1,data.length));
  if(!input)throw new Error('同步压缩内存分配失败');
  let output=0;
  try {
    output=encoder._malloc(capacity);
    if(!output)throw new Error('同步压缩内存分配失败');
    encoder.HEAPU8.set(data,input);
    const length=encoder._encode(11,24,0,data.length,input,capacity,output);
    if(length<0||length>capacity)throw new Error('同步数据压缩失败');
    return encrypt(encoder.HEAPU8.slice(output,output+length),key,iv);
  } finally {
    encoder._free(input);
    if(output)encoder._free(output);
  }
}
