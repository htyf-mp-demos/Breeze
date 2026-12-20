import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publishComicSnapshot,staleComicSnapshots,type WriteSyncRemote} from '../src/sync/publishComicSnapshot';

test('清理仅包含同步根目录内超出三份且不是本次上传的快照',()=>{
 const files=['/Breeze_v1/comic_1.bin','/Breeze_v1/comic_2.bin','/Breeze_v1/comic_3.bin','/Breeze_v1/comic_4.bin','/Breeze_v1/settings_1.bin','/Breeze/comic_0.bin'];
 assert.deepEqual(staleComicSnapshots(files,'/Breeze_v1/comic_1.bin'),[]);
 assert.deepEqual(staleComicSnapshots(files,'/Breeze_v1/comic_4.bin'),['/Breeze_v1/comic_1.bin']);
});
test('先上传内容再更新 MD5，完成后才清理旧快照',async()=>{
 const events:string[]=[],remote:WriteSyncRemote={testConnection:async()=>{events.push('test');},ensureRemoteReady:async()=>{events.push('ensure');},uploadFile:async(path,bytes,type)=>{events.push(`put:${path}:${type??''}:${bytes.length}`);},listFiles:async()=>{events.push('list');return ['/Breeze_v1/comic_1.bin','/Breeze_v1/comic_2.bin','/Breeze_v1/comic_3.bin','/Breeze_v1/comic_4.bin'];},deleteFiles:async paths=>{events.push(`delete:${paths.join(',')}`);}};
 const result=await publishComicSnapshot({remote,payload:Uint8Array.of(1,2),timestamp:4,checksum:()=> 'a'.repeat(32)});
 assert.equal(result.path,'/Breeze_v1/comic_4.bin');assert.deepEqual(events,['test','ensure','put:/Breeze_v1/comic_4.bin::2','put:/Breeze_v1/comic.md5:text/plain; charset=utf-8:32','list','delete:/Breeze_v1/comic_1.bin']);
});
test('快照或 MD5 上传失败时不清理已有文件',async()=>{
 for(const fail of ['/Breeze_v1/comic_5.bin','/Breeze_v1/comic.md5']){
  const events:string[]=[],remote:WriteSyncRemote={testConnection:async()=>{},ensureRemoteReady:async()=>{},uploadFile:async path=>{events.push(path);if(path===fail)throw Error('失败');},listFiles:async()=>{events.push('list');return [];},deleteFiles:async()=>{events.push('delete');}};
  await assert.rejects(publishComicSnapshot({remote,payload:Uint8Array.of(1),timestamp:5,checksum:()=> 'b'.repeat(32)}),/失败/);assert.equal(events.includes('list'),false);assert.equal(events.includes('delete'),false);
 }
});
