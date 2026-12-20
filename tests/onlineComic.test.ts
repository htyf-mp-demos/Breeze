import {test} from 'node:test';
import assert from 'node:assert/strict';
import {UnifiedComicPlugin} from '../src/plugin/unifiedComicPlugin';
import {getOnlineComicDetail, searchOnlineComics} from '../src/reader/onlineComic';
import {fetchReadSnapshot} from '../src/reader/readSnapshot';

test('搜索、详情和章节快照按源协议连续调用并归一化来源', async () => {
  const calls: Array<{path: string; payload: any}> = [];
  const plugin = new UnifiedComicPlugin(' ((example)) ', {async call(path, args) {
    calls.push({path, payload: args[0]});
    if (path === 'searchComic') return {source:'old', extern:{cursor:'next'}, data:{paging:{page:'2', pages:3, hasReachedMax:true}, items:[{id:42,title:'漫画',raw:{source:'old'}}]}};
    if (path === 'getComicDetail') return {source:'old', data:{normal:{eps:[{id:'raw',logicalKey:'logical',requestId:'remote',storageChapterId:'local',name:'第一话',order:1,extern:{token:'value'}}]}}};
    return {chapter:{id:'remote',pages:[{path:'1.jpg',url:'https://image'}]}};
  }});
  const search = await searchOnlineComics(plugin, {keyword:'漫画',page:2,isSearchAggregate:false,extern:{cursor:'previous'}});
  assert.equal(search.source,'example');
  assert.equal(search.items[0].raw.source,'example');
  assert.equal(search.items[0].id,'42');
  assert.equal(search.paging.page,2);
  assert.equal(search.paging.hasReachedMax,true);
  assert.deepEqual(search.extern,{cursor:'next'});
  assert.deepEqual(calls[0].payload,{keyword:'漫画',page:2,isSearchAggregate:false,extern:{cursor:'previous'}});
  const detail = await getOnlineComicDetail(plugin, search.items[0].id);
  const snapshot = await fetchReadSnapshot(plugin, {comicId:'42',order:1,chapters:detail.chapters,selectedChapterId:'remote',requestId:'',logicalKey:'',storageChapterId:'',chapterExtern:{},hashChapterId:()=> 'hash'});
  assert.deepEqual(calls[1].payload,{comicId:'42',extern:{}});
  assert.deepEqual(calls[2].payload,{comicId:'42',chapterId:'remote',extern:{token:'value',order:1}});
  assert.equal(snapshot.epId,'logical');
  assert.equal(snapshot.docs[0].storageChapterId,'local');
});

test('无效身份和插件响应报错，未指定 extern 时发送空对象', async () => {
  assert.throws(() => new UnifiedComicPlugin('( )', {call: async () => ({})}), /identity/);
  let payload: unknown;
  const plugin = new UnifiedComicPlugin('id', {async call(_, args) {payload = args[0]; return [];}});
  await assert.rejects(plugin.call('getComicDetail',[{comicId:'x'}]), /插件返回格式错误/);
  assert.deepEqual(payload,{comicId:'x',extern:{}});
});
