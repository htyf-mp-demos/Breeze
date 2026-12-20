import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detailChapterGroups,detailChapterSections} from '../src/reader/detailChapterGroups';
const chapter=(id:string,groupTitle:string)=>({id,name:id,groupTitle,order:Number(id),extern:{}});
test('交错分组保持组首次出现顺序及原始章节索引',()=>{
 const chapters=[chapter('1',' A '),chapter('2','B'),chapter('3','A'),chapter('4','')];
 const groups=detailChapterGroups(chapters,false);
 assert.deepEqual(groups.map(g=>[g.title,g.items.map(i=>i.index)]),[['A',[0,2]],['B',[1]],['',[3]]]);
 assert.deepEqual(chapters.map(c=>c.id),['1','2','3','4']);
});
test('倒序先翻转全列表再分组，打开章节仍使用原始索引',()=>{
 const chapters=[chapter('1','A'),chapter('2','B'),chapter('3','A'),chapter('4','')];
 assert.deepEqual(detailChapterGroups(chapters,true).map(g=>[g.title,g.items.map(i=>[i.chapter.id,i.index])]),[['',[['4',3]]],['A',[['3',2],['1',0]]],['B',[['2',1]]]]);
 assert.deepEqual(detailChapterGroups([],true),[]);
});


test('折叠保留组信息及下载目标，展开后保持原始索引',()=>{
 const groups=detailChapterGroups([chapter('1','A'),chapter('2','B'),chapter('3','A')],true);
 const collapsed=detailChapterSections(groups,new Set(['A']));
 assert.deepEqual(collapsed.map(g=>[g.title,g.data.map(item=>item.index),g.items.map(item=>item.index)]),[['A',[],[2,0]],['B',[1],[1]]]);
 assert.deepEqual(detailChapterSections(groups,new Set()).map(g=>g.data.map(item=>item.index)),[[2,0],[1]]);
});
