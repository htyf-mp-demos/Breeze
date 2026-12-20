import {test} from 'node:test';
import assert from 'node:assert/strict';
import {offlineReadSnapshot} from '../src/reader/offlineSnapshot.ts';
const base = {pluginId:'p',comicId:'c',order:2,chaptersJson:'[]',detailJson:'{}',hashChapterId:id=>`hash:${id}`};

test('本地章节按 order 优先，旧数据使用原 id 作为存储目录', () => {
  const chapters = [{id:'first',order:1,images:[{path:'a'}]}, {id:'Gallery',logicalKey:'part2',taskChapterId:'request2',name:'  第二话 ',order:2,images:[{id:'',name:'a.jpg',path:'a',url:'server',extern:{k:1}}]}];
  const result = offlineReadSnapshot({...base,chaptersJson:JSON.stringify(chapters)});
  assert.equal(result.epId,'part2'); assert.equal(result.epName,'第二话');
  assert.deepEqual(result.docs,[{id:'part2',originalName:'a.jpg',path:'a',fileServer:'server',storageChapterId:'Gallery',extern:{k:1}}]);
});

test('主记录无图片时使用详情 fallback 并保留源端字段转换', () => {
  const detailJson = JSON.stringify({extern:{downloadChapters:[{id:'Gallery',logicalKey:'part2',requestId:'ignored',taskChapterId:'req',order:2,images:[{path:'b'}]}]}});
  const result = offlineReadSnapshot({...base,chaptersJson:JSON.stringify([{id:'empty',order:2,images:[]}]),detailJson});
  assert.equal(result.epId,'part2');
  assert.equal(result.docs[0].storageChapterId,'hash:part2');
});

test('无匹配时回退第一章，空章节和无效插件显式失败', () => {
  const chaptersJson = JSON.stringify([{id:'x',order:4,storageChapterId:'dir',images:[{path:'p'}]}]);
  assert.equal(offlineReadSnapshot({...base,chaptersJson}).epId,'x');
  assert.throws(()=>offlineReadSnapshot(base),/没有章节数据/);
  assert.throws(()=>offlineReadSnapshot({...base,pluginId:' '}),/pluginId/);
});
