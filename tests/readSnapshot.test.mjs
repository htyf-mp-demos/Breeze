import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchReadSnapshot} from '../src/reader/readSnapshot.ts';
const base = {comicId: 'comic', order: 2, chapters: [], requestId: '', logicalKey: '', storageChapterId: '', chapterExtern: {}, hashChapterId: id => `hash:${id}`};

test('章节 ID 按请求 ID、漫画 ID、空 ID 回退，最后成功即停止', async () => {
  const calls = [];
  const plugin = {async call(path, args) {calls.push({path, payload: args[0]}); return {data: {comic: {title: '漫画'}, chapter: {id: 'remote', pages: calls.length === 3 ? [{path: 'p', fileServer: 'u'}] : []}}};}};
  const result = await fetchReadSnapshot(plugin, {...base, chapters: [{id: 'logical', requestId: 'request', order: 2, extern: {order: 100, token: 'chapter'}}], chapterExtern: {token: 'original'}});
  assert.deepEqual(calls.map(x => x.payload.chapterId), ['request', 'comic', undefined]);
  assert.deepEqual(calls[0].payload.extern, {token: 'chapter', order: 2});
  assert.equal(result.epId, 'logical');
  assert.equal(result.epName, '漫画');
  assert.equal(result.docs[0].id, 'logical');
  assert.equal(result.docs[0].storageChapterId, 'hash:logical');
  assert.equal(result.docs[0].fileServer, 'u');
});

test('显式请求和逻辑标识不使用章节列表，错误立即传播', async () => {
  const calls = [];
  const plugin = {async call(_path, args) {calls.push(args[0]); throw Error('offline');}};
  await assert.rejects(fetchReadSnapshot(plugin, {...base, requestId: '  req  ', logicalKey: 'logical', chapters: [{id:'wrong', order:2, extern:{bad:true}}]}), /offline/);
  assert.deepEqual(calls, [{comicId:'comic', chapterId:'req', extern:{order:2}}]);
});

test('selected 可匹配 requestId；pages 为空时兼容 docs 和显式存储 ID', async () => {
  const plugin = {async call() {return {chapter:{epId:'remote',epName:'章节',pages:[],docs:[{id:'p1',originalName:'one',url:'url',extern:{x:1}}]}};}};
  const result = await fetchReadSnapshot(plugin, {...base, selectedChapterId: 'external', storageChapterId:'  local  ', chapters:[{id:'canonical', requestId:'external', order:8, extern:{}}]});
  assert.equal(result.epId, 'canonical');
  assert.equal(result.epName, '章节');
  assert.deepEqual(result.docs, [{id:'p1',originalName:'one',path:'',fileServer:'url',storageChapterId:'local',extern:{x:1}}]);
});
