import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectRemoteComicFile,sortRemoteComicFiles} from '../src/sync/remoteComicFiles';

test('只在同步根目录按时间和路径逆序选择漫画快照',()=>{
  const paths=['Breeze/comic_999.bin','/Breeze_v1/comic_9.bin','Breeze_v1/settings_99.bin','Breeze_v1/a/comic_10.bin','Breeze_v1/b/comic_10.bin','Breeze_v10/comic_99.bin','Breeze_v1/comic_bad.bin'];
  assert.deepEqual(sortRemoteComicFiles(paths),['Breeze_v1/b/comic_10.bin','Breeze_v1/a/comic_10.bin','/Breeze_v1/comic_9.bin']);
});
test('跳过下载失败与校验不符的快照，找到匹配 MD5 的旧文件',async()=>{
  const calls:string[]=[],selected=await selectRemoteComicFile({paths:['Breeze_v1/comic_1.bin','Breeze_v1/comic_2.bin','Breeze_v1/comic_3.bin'],md5:'ok',download:async path=>{calls.push(path);if(path.endsWith('3.bin'))throw Error('failed');return Uint8Array.of(path.endsWith('1.bin')?1:2);},checksum:bytes=>bytes[0]===1?'ok':'bad'});
  assert.equal(selected?.path,'Breeze_v1/comic_1.bin');assert.deepEqual(calls,['Breeze_v1/comic_3.bin','Breeze_v1/comic_2.bin','Breeze_v1/comic_1.bin']);
});
test('远端未提供 MD5 时不下载也不猜测快照',async()=>{
  let calls=0;assert.equal(await selectRemoteComicFile({paths:['Breeze_v1/comic_1.bin'],md5:'',download:async()=>{calls++;return new Uint8Array();},checksum:()=>''}),null);assert.equal(calls,0);
});
