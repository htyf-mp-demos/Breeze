import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv,createDecipheriv,createHash} from 'node:crypto';
import {brotliCompressSync} from 'node:zlib';
import {favoriteToSync,historyToSync} from '../src/sync/comicRecordCodec';
import {previewComicSync} from '../src/sync/previewComicSync';

const base={source:'plugin',comicId:'book',title:'漫画',description:'简介',cover:{path:'封面'},creator:{name:'作者'},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-02T00:00:00.000Z',deleted:false};
const encrypt=(plain:Buffer)=>{const cipher=createCipheriv('aes-256-ctr',Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),Buffer.from('7qFwTxwH&iyuw35f'));return Buffer.concat([cipher.update(brotliCompressSync(plain)),cipher.final()]);};
const decrypt=(bytes:Uint8Array,key:Uint8Array,iv:Uint8Array)=>{const cipher=createDecipheriv('aes-256-ctr',key,iv);return Buffer.concat([cipher.update(bytes),cipher.final()]);};
const checksum=(bytes:Uint8Array)=>createHash('md5').update(bytes).digest('hex');
function remote(bytes:Uint8Array,md5=checksum(bytes)) {return {listFiles:async()=>['/Breeze_v1/comic_5.bin'],readMd5:async()=>md5,readFile:async()=>bytes};}
test('从隔离远端读取、校验并解密历史与收藏预览',async()=>{
  const history={...base,chapterId:'ep1',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,lastReadAt:base.updatedAt};
  const raw={version:'v1',histories:[historyToSync(history)],favorites:[favoriteToSync(base)],folders:[{syncId:'folder'}],links:[],follows:[],readPreferences:[{uniqueKey:'plugin:book',source:'plugin',comicId:'book',updatedAt:base.updatedAt,deleted:false,overridesJson:JSON.stringify({readMode:2,doublePageMode:true,volumeKeyPageTurn:false})}]};
  const preview=await previewComicSync(remote(encrypt(Buffer.from(JSON.stringify(raw)))),decrypt,checksum);
  assert.equal(preview?.path,'/Breeze_v1/comic_5.bin');assert.deepEqual(preview?.histories,[history]);assert.deepEqual(preview?.favorites,[base]);assert.deepEqual(preview?.raw.folders,raw.folders);
  assert.deepEqual(preview?.readPreferences[0].preference,{mode:'rtl',double:true});assert.deepEqual(preview?.readPreferences[0].unmapped,{volumeKeyPageTurn:false});
});
test('无匹配校验或载荷无效时不返回可应用的预览',async()=>{
  const payload=encrypt(Buffer.from('{"version":"v1"}'));
  assert.equal(await previewComicSync(remote(payload,'wrong'),decrypt,checksum),null);
  await assert.rejects(previewComicSync(remote(encrypt(Buffer.from('{"version":"v2"}'))),decrypt,checksum),/版本/);
  await assert.rejects(previewComicSync(remote(encrypt(Buffer.from('{"version":"v1","folders":{}}'))),decrypt,checksum),/folders/);
  await assert.rejects(previewComicSync(remote(encrypt(Buffer.from('{"version":"v1","readPreferences":[{"source":"p"}]}'))),decrypt,checksum),/偏好/);
  await assert.rejects(previewComicSync(remote(encrypt(Buffer.from([0xff]))),decrypt,checksum),/UTF-8/);
});
