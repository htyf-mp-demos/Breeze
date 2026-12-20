import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {brotliCompressSync,brotliDecompressSync,createBrotliCompress,constants} from 'node:zlib';
import {decodeComicPayload} from '../src/sync/decodeComicPayload';
import {encodeComicPayload} from '../src/sync/encodeComicPayload';

const encrypt=(bytes:Uint8Array,key:Uint8Array,iv:Uint8Array)=>{const cipher=createCipheriv('aes-256-ctr',key,iv);return Buffer.concat([cipher.update(bytes),cipher.final()]);};
const decrypt=(bytes:Uint8Array,key:Uint8Array,iv:Uint8Array)=>{const cipher=createDecipheriv('aes-256-ctr',key,iv);return Buffer.concat([cipher.update(bytes),cipher.final()]);};

test('写出符合 Brotli 和 AES-256-CTR 的数据，支持空数据和不可压缩内容',()=>{
  for(const data of [Buffer.alloc(0),Buffer.from('漫画阅读历史'.repeat(3000)),randomBytes(256*1024)]){
    const encoded=encodeComicPayload(data,encrypt),compressed=decrypt(encoded,Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),Buffer.from('7qFwTxwH&iyuw35f'));
    assert.deepEqual(brotliDecompressSync(compressed),data);
    assert.deepEqual(Buffer.from(decodeComicPayload(encoded,decrypt)),data);
  }
});

test('读取与源端 Brotli 和 AES-256-CTR 格式相同的隔离测试数据',()=>{
  const data=Buffer.from(JSON.stringify({version:'v1',histories:[{uniqueKey:'p:c',pageIndex:3}],favorites:[],folders:[],links:[]}));
  const compressed=brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:11,[constants.BROTLI_PARAM_LGWIN]:24}});
  const cipher=createCipheriv('aes-256-ctr',Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),Buffer.from('7qFwTxwH&iyuw35f'));
  const encrypted=Buffer.concat([cipher.update(compressed),cipher.final()]);
  const decoded=decodeComicPayload(encrypted,(bytes,key,iv)=>{const decipher=createDecipheriv('aes-256-ctr',key,iv);return Buffer.concat([decipher.update(bytes),decipher.final()]);});
  assert.deepEqual(Buffer.from(decoded),data);
});

test('读取分段写入并显式 flush 的 Brotli 流',async()=>{
  const data=Buffer.from(JSON.stringify({version:'v1',histories:Array.from({length:500},(_,i)=>({uniqueKey:`图源:${i}`,chapterId:'章节',pageIndex:i+2}))}));
  const stream=createBrotliCompress({params:{[constants.BROTLI_PARAM_QUALITY]:11,[constants.BROTLI_PARAM_LGWIN]:24}}),chunks:Buffer[]=[];
  stream.on('data',chunk=>chunks.push(chunk));
  const finished=new Promise<void>((resolve,reject)=>{stream.on('end',resolve);stream.on('error',reject);});
  stream.write(data.subarray(0,Math.floor(data.length/2)));
  stream.write(data.subarray(Math.floor(data.length/2)));
  await new Promise<void>(resolve=>stream.flush(resolve));
  stream.end();await finished;
  const cipher=createCipheriv('aes-256-ctr',Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),Buffer.from('7qFwTxwH&iyuw35f'));
  const encrypted=Buffer.concat([cipher.update(Buffer.concat(chunks)),cipher.final()]);
  const decoded=decodeComicPayload(encrypted,(bytes,key,iv)=>{const decipher=createDecipheriv('aes-256-ctr',key,iv);return Buffer.concat([decipher.update(bytes),decipher.final()]);});
  assert.deepEqual(Buffer.from(decoded),data);
});

test('读取超过内部缓冲区的多段 Brotli 流',async()=>{
  // 源端 CompressorWriter 的缓冲区为 4096 字节；混合可压缩与随机数据，
  // 覆盖跨多个输入块及压缩元块的情况。
  const data=Buffer.concat([Buffer.from('漫画阅读历史和章节设置'.repeat(30000)),randomBytes(512*1024)]);
  const stream=createBrotliCompress({params:{[constants.BROTLI_PARAM_QUALITY]:11,[constants.BROTLI_PARAM_LGWIN]:24}}),chunks:Buffer[]=[];
  stream.on('data',chunk=>chunks.push(chunk));
  const finished=new Promise<void>((resolve,reject)=>{stream.on('end',resolve);stream.on('error',reject);});
  for(let offset=0;offset<data.length;offset+=4096)stream.write(data.subarray(offset,offset+4096));
  await new Promise<void>(resolve=>stream.flush(resolve));
  stream.end();await finished;
  const key=Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),iv=Buffer.from('7qFwTxwH&iyuw35f');
  const encrypted=encrypt(Buffer.concat(chunks),key,iv);
  assert.deepEqual(Buffer.from(decodeComicPayload(encrypted,decrypt)),data);
});
