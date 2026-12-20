import {test} from 'node:test';
import assert from 'node:assert/strict';
import {downloadedImageIdentity,fetchDownloadChapter} from '../src/reader/downloadChapterSnapshot';

const chapter={id:'logical',requestId:'remote',storageId:'local',name:'第一章',order:2,groupTitle:'',extern:{token:'t',chapterId:'old'}};
test('下载调用 getChapter 并分离请求、逻辑、存储和返回的章节 ID',async()=>{
  const calls:unknown[]=[];
  const result=await fetchDownloadChapter({call:async(path,args)=>{calls.push({path,args});return {data:{chapter:{id:'decode-123',name:'插件章节',pages:[{id:'p',name:'页',path:'image',url:'https://image',extern:{token:'image-token'}}]}}};}},{comicId:'comic',chapter,hashChapterId:()=>{throw Error('已有存储 ID');}});
  assert.deepEqual(calls,[{path:'getChapter',args:[{comicId:'comic',chapterId:'remote',extern:{token:'t',chapterId:'remote'}}]}]);
  assert.equal(result.downloadChapterId,'decode-123');assert.equal(result.snapshot.epId,'logical');assert.equal(result.snapshot.epName,'第一章');
  assert.deepEqual(result.snapshot.docs[0],{id:'p',originalName:'页',path:'image',fileServer:'https://image',storageChapterId:'local',extern:{token:'image-token'}});
});
test('旧格式 docs、缺省请求 ID 和本地哈希与源端一致',async()=>{
  let received:unknown;
  const result=await fetchDownloadChapter({call:async(_path,args)=>{received=args;return {chapter:{epId:'',epName:'源名称',docs:[{path:'p',fileServer:'u'}]}};}},{comicId:'c',chapter:{...chapter,requestId:null,storageId:null,name:''},hashChapterId:id=>`hash-${id}`});
  assert.deepEqual(received,[{comicId:'c',chapterId:'logical',extern:{token:'t',chapterId:'logical'}}]);
  assert.equal(result.downloadChapterId,'');assert.equal(result.snapshot.epName,'源名称');assert.equal(result.snapshot.docs[0].storageChapterId,'hash-logical');
});
test('插件异常直接传给下载重试逻辑',async()=>{
  await assert.rejects(fetchDownloadChapter({call:async()=>{throw Error('章节请求失败');}},{comicId:'c',chapter,hashChapterId:()=>''}),/章节请求失败/);
});
test('选择的章节名称只有空白时使用图源返回的名称',async()=>{
  const result=await fetchDownloadChapter({call:async()=>({chapter:{epName:'图源章节',docs:[]}})},{comicId:'c',chapter:{...chapter,name:'  '},hashChapterId:()=>''});
  assert.equal(result.snapshot.epName,'图源章节');
});
test('下载图片缺失 ID 和名称时按路径生成不同身份与文件名',()=>{
  assert.deepEqual(downloadedImageIdentity('','','pages/01.jpg','chapter'),{id:'01',name:'01.jpg'});
  assert.deepEqual(downloadedImageIdentity('','','pages/第2页.png','chapter'),{id:'_2_',name:'第2页.png'});
  assert.deepEqual(downloadedImageIdentity('provided',' 名称 ','ignored.jpg','chapter'),{id:'provided',name:'名称'});
  assert.deepEqual(downloadedImageIdentity('','cover.webp','','chapter'),{id:'cover',name:'cover.webp'});
});
