import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onlineChaptersFromDetail} from '../src/reader/chapterAdapter.ts';
import {fetchReadSnapshot} from '../src/reader/readSnapshot.ts';

test('详情章节按源优先级规范化并稳定排序', () => {
  const result = onlineChaptersFromDetail({data:{normal:{eps:[
    {id:' gallery ',logicalKey:' l2 ',requestId:' r2 ',storageChapterId:' s2 ',name:' B ',order:2,groupTitle:' G ',extern:{n:1}},
    {id:'a',name:'A',order:1}, {requestId:'r3',name:'C',order:2},
  ]}}});
  assert.deepEqual(result.map(x => x.id), ['a','l2','r3']);
  assert.deepEqual(result[1], {id:'l2',requestId:'r2',storageId:'s2',name:'B',order:2,groupTitle:'G',extern:{n:1}});
});

test('存在非正 order 时保持原顺序；字段错误抛出', () => {
  const chapters = onlineChaptersFromDetail({normal:{eps:[{name:'B',order:2},{name:'Unknown',order:0},{name:'A',order:1}]}});
  assert.deepEqual(chapters.map(x => x.name), ['B','Unknown','A']);
  assert.throws(() => onlineChaptersFromDetail({normal:{eps:[{name:'x',order:'1'}]}}), /order/);
  assert.throws(() => onlineChaptersFromDetail({normal:{}}), /eps/);
});

test('规范化结果可直接用于快照请求匹配', async () => {
  const chapters = onlineChaptersFromDetail({normal:{eps:[{id:'raw',logicalKey:'logical',requestId:'remote',storageChapterId:'local',name:'One',order:1,extern:{x:1}}]}});
  const calls = [];
  const result = await fetchReadSnapshot({async call(_, args) {calls.push(args[0]); return {chapter:{pages:[{path:'p'}]}};}}, {comicId:'c', order:1, chapters, selectedChapterId:'remote', requestId:'', logicalKey:'',storageChapterId:'',chapterExtern:{},hashChapterId:()=>'hash'});
  assert.equal(calls[0].chapterId, 'remote');
  assert.equal(result.epId, 'logical');
  assert.equal(result.docs[0].storageChapterId, 'local');
});
