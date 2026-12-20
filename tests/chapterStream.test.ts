import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildChapterStream,chapterStreamSlotKey,initialChapterSlot,remapStreamPosition,mapStreamDoublePageToggle,seedChapterSlot,observeStreamSlot,visibleChapterSlots,middleVisibleChapterSlot,columnVisibleBoundaries,type StreamChapter} from '../src/reader/chapterStream';
const chapter=(index:number,count:number):StreamChapter=>({index,snapshot:{epId:String(index),epName:`第${index}章`,epPages:String(count),length:count,docs:Array.from({length:count},(_,n)=>({id:String(n+1),path:`${n+1}.jpg`,originalName:'',fileServer:'',storageChapterId:'',extern:{}}))}});
test('跨章槽位保留各自身份，过渡项独占且首页留白每章重置',()=>{
  const slots=buildChapterStream([chapter(0,3),chapter(1,2)],true,true);
  assert.deepEqual(slots.map(slot=>slot.kind==='page'?`${slot.chapter.index}:${slot.localSlot}:${slot.pages.map(page=>page?.id??'_').join(',')}`:slot.kind),['0:0:_,1','0:1:2,3','transition','1:0:_,1','1:1:2,_']);
});
test('单页模式追加章节不改变先前槽位和局部页码',()=>{
  const before=buildChapterStream([chapter(3,2)],false,false),after=buildChapterStream([chapter(3,2),chapter(4,1)],false,false);
  assert.deepEqual(after.slice(0,before.length),before);assert.equal(after[2].kind,'transition');if(after[2].kind==='transition'){assert.equal(after[2].previous.index,3);assert.equal(after[2].chapter.index,4);}assert.equal(after[3].kind==='page'&&after[3].localSlot,0);
});


test('向前插入章节后原有图片槽位键保持稳定',()=>{
 const original=buildChapterStream([chapter(2,3),chapter(3,2)],true,true);
 const extended=buildChapterStream([chapter(1,2),chapter(2,3),chapter(3,2)],true,true);
 const originalPageKeys=original.filter(item=>item.kind==='page').map(chapterStreamSlotKey);
 const originalSet=new Set(originalPageKeys);
 assert.deepEqual(extended.map(chapterStreamSlotKey).filter(key=>originalSet.has(key)),originalPageKeys);
 assert.equal(new Set(extended.map(chapterStreamSlotKey)).size,extended.length);
});
test('插入前发出的可见项事件保留原章节身份',()=>{
 const original=buildChapterStream([chapter(2,3)],false,false);
 const extended=buildChapterStream([chapter(1,3),chapter(2,3)],false,false);
 const visible=visibleChapterSlots([{index:0,item:original[0]}]);
 assert.equal(visible[0].item.chapter.index,2);
 assert.equal(extended[visible[0].index].chapter.index,1);
 assert.equal(chapterStreamSlotKey(visible[0].item),chapterStreamSlotKey(extended[4]));
});
test('条漫一屏可见多个槽位时使用中间槽位，同时保留首项用于恢复',()=>{
 const slots=buildChapterStream([chapter(0,3),chapter(1,2)],false,false);
 const visible=visibleChapterSlots([{index:3,item:slots[3]},{index:1,item:slots[1]},{index:2,item:slots[2]},{index:null,item:slots[0]}]);
 assert.equal(chapterStreamSlotKey(visible[0].item),chapterStreamSlotKey(slots[1]));
 assert.equal(middleVisibleChapterSlot(visible),slots[2]);
 assert.equal(middleVisibleChapterSlot(visible.slice(0,2)),slots[2]);
 assert.equal(middleVisibleChapterSlot([]),null);
 assert.equal(middleVisibleChapterSlot(visible.slice(1))?.kind,'transition');
});
test('条漫恢复到章末或前置边界后应继续解析相邻章节',()=>{
 const catalog=[{name:'一'},{name:'二'},{name:'三'}],slots=buildChapterStream([chapter(1,3)],false,false,catalog);
 const visible=(...indices:number[])=>indices.map(index=>({index,item:slots[index]}));
 assert.deepEqual(columnVisibleBoundaries(visible(3),slots),{previous:false,next:true});
 assert.deepEqual(columnVisibleBoundaries(visible(0),slots),{previous:true,next:false});
 assert.deepEqual(columnVisibleBoundaries(visible(1),slots),{previous:false,next:false});
 assert.deepEqual(columnVisibleBoundaries([],slots),{previous:false,next:false});
});
test('待加载过渡占位与加载后的过渡项使用同一键，最后一章不追加占位',()=>{
 const catalog=[{name:'第一章'},{name:'第二章'},{name:'第三章'}];
 const before=buildChapterStream([chapter(0,2)],false,false,catalog);
 const boundary=before.at(-1)!;assert.equal(boundary.kind,'boundary');
 if(boundary.kind==='boundary'){assert.equal(boundary.chapter.index,0);assert.equal(boundary.nextIndex,1);assert.equal(boundary.nextTitle,'第二章');}
 const after=buildChapterStream([chapter(0,2),chapter(1,2)],false,false,catalog);
 assert.equal(after[2].kind,'transition');assert.equal(chapterStreamSlotKey(boundary),chapterStreamSlotKey(after[2]));
 assert.equal(after.at(-1)?.kind,'boundary');
 const last=buildChapterStream([chapter(1,2),chapter(2,2)],true,true,catalog);
 assert.equal(last.at(-1)?.kind,'page');assert.equal(new Set(last.map(chapterStreamSlotKey)).size,last.length);
});
test('上一章占位与已加载过渡键一致，初始页码不受过渡项偏移',()=>{
 const catalog=[{name:'一'},{name:'二'},{name:'三'}];
 const slots=buildChapterStream([chapter(1,5)],true,true,catalog);
 const boundary=slots[0];assert.equal(boundary.kind,'boundary');
 if(boundary.kind==='boundary'){assert.equal(boundary.direction,'previous');assert.equal(boundary.previousTitle,'一');assert.equal(boundary.nextTitle,'第1章');}
 assert.equal(initialChapterSlot(slots,1,2,true,true),1);
 assert.equal(initialChapterSlot(slots,1,6,true,true),3);
 assert.equal(initialChapterSlot(slots,1,999,true,true),3);
 const loaded=buildChapterStream([chapter(0,2),chapter(1,5)],true,true,catalog);
 const transition=loaded.find(item=>item.kind==='transition'&&item.chapter.index===1)!;
 assert.equal(chapterStreamSlotKey(boundary),chapterStreamSlotKey(transition));
 assert.equal(new Set(loaded.map(chapterStreamSlotKey)).size,loaded.length);
});
test('过渡与未加载边界只报告过渡状态，图片槽位才报告章节与历史页码',()=>{
 const chapters=[chapter(1,3),chapter(2,3)],catalog=[{name:'一'},{name:'二'},{name:'三'},{name:'四'}];
 const slots=buildChapterStream(chapters,true,false,catalog);
 const first=slots.find(item=>item.kind==='page'&&item.chapter.index===1)!;
 const last=slots.find(item=>item.kind==='page'&&item.chapter.index===2&&item.localSlot===1)!;
 assert.deepEqual(observeStreamSlot(first,true,false),{kind:'page',page:2,chapterIndex:1,snapshot:chapters[0].snapshot});
 assert.deepEqual(observeStreamSlot(last,true,false),{kind:'page',page:4,chapterIndex:2,snapshot:chapters[1].snapshot});
 for(const item of slots.filter(item=>item.kind!=='page'))assert.deepEqual(observeStreamSlot(item,true,false),{kind:'transition'});
});


test('连续章节单双页切换以当前章节图片为锚，不计入前面章节及过渡项',()=>{
 const chapters=[chapter(0,3),chapter(1,3)],catalog=[{name:'一'},{name:'二'}];
 const double=buildChapterStream(chapters,true,true,catalog);
 const firstSecond=double.find(slot=>slot.kind==='page'&&slot.chapter.index===1&&slot.localSlot===0)!;
 const toSingle=mapStreamDoublePageToggle({chapters,currentKey:chapterStreamSlotKey(firstSecond)},false,true,catalog)!;
 assert.equal(toSingle.targetKey,'1-0');
 const single=buildChapterStream(chapters,false,true,catalog);
 const firstSecondSingle=single.find(slot=>slot.kind==='page'&&slot.chapter.index===1&&slot.localSlot===0)!;
 const toDouble=mapStreamDoublePageToggle({chapters,currentKey:chapterStreamSlotKey(firstSecondSingle)},true,true,catalog)!;
 assert.equal(toDouble.targetKey,'1-0');
 assert.equal(mapStreamDoublePageToggle({chapters,currentKey:'missing'},true,true,catalog),null);
});


test('进度条跳转保留相邻章节并定位当前章节的单双页槽位',()=>{
 const chapters=[chapter(0,3),chapter(1,4),chapter(2,2)],catalog=[{name:'一'},{name:'二'},{name:'三'}],position={chapters,currentKey:'1-0'};
 const single=seedChapterSlot(position,1,2,false,false,catalog);
 assert.equal(single?.targetKey,'1-2');assert.strictEqual(single?.chapters,chapters);
 const double=seedChapterSlot(position,1,2,true,true,catalog);
 assert.equal(double?.targetKey,'1-2');assert.strictEqual(double?.chapters,chapters);
 assert.equal(seedChapterSlot(position,1,99,true,true,catalog)?.targetKey,'1-2');
 assert.equal(seedChapterSlot(position,1,-5,false,false,catalog)?.targetKey,'1-0');
 assert.equal(seedChapterSlot(position,8,0,false,false,catalog),null);
 assert.equal(seedChapterSlot(position,1,NaN,false,false,catalog),null);
});

test('大量连续章节追加时，旧页身份、章节进度和过渡键保持稳定',()=>{
 const catalog=Array.from({length:120},(_,index)=>({name:`第${index}章`}));
 const chapters=catalog.map((_,index)=>chapter(index,1+index%7));
 for(const doublePage of [false,true])for(const leadingBlank of [false,true]){
  let previous=buildChapterStream(chapters.slice(0,1),doublePage,leadingBlank,catalog);
  for(let count=2;count<=chapters.length;count++){
   const next=buildChapterStream(chapters.slice(0,count),doublePage,leadingBlank,catalog);
   const keys=next.map(chapterStreamSlotKey);
   assert.equal(new Set(keys).size,keys.length);
   // 上次的末尾待加载边界在追加后成为同一个过渡槽位。
   assert.deepEqual(next.slice(0,previous.length).map(chapterStreamSlotKey),previous.map(chapterStreamSlotKey));
   const lastChapter=chapters[count-1];
   const page=next.find(item=>item.kind==='page'&&item.chapter.index===lastChapter.index)!;
   const observation=observeStreamSlot(page,doublePage,leadingBlank);
   assert.equal(observation.kind,'page');
   if(observation.kind==='page'){
    assert.equal(observation.chapterIndex,lastChapter.index);
    assert.equal(observation.snapshot.epId,lastChapter.snapshot.epId);
    assert.equal(observation.page,2);
   }
   const boundary=next.find(item=>item.kind==='transition'&&item.chapter.index===lastChapter.index)!;
   assert.deepEqual(observeStreamSlot(boundary,doublePage,leadingBlank),{kind:'transition'});
   previous=next;
  }
 }
});

test('关闭衔接卡片同时去除首尾边界，按章重新配对且保持页面键',()=>{
 const chapters=[chapter(1,3),chapter(2,2)];
 const catalog=['甲','乙','丙','丁'].map(name=>({name}));
 const pages=buildChapterStream(chapters,true,true,catalog,false);
 assert.deepEqual(pages.map(chapterStreamSlotKey),['1-0','1-1','2-0','2-1']);
 assert.deepEqual(pages,buildChapterStream(chapters,true,true,catalog).filter(slot=>slot.kind==='page'));
 assert.equal(initialChapterSlot(pages,2,2,true,true),2);
});
test('在过渡项上关闭衔接优先下一章首页，末尾待加载时回落末页',()=>{
 const chapters=[chapter(1,3),chapter(2,2)];
 const catalog=['甲','乙','丙','丁'].map(name=>({name}));
 const map=(currentKey:string,show=true)=>remapStreamPosition({chapters,currentKey},false,true,false,true,catalog,show)?.targetKey;
 assert.equal(map('transition-1',false),'1-0');
 assert.equal(map('transition-2',false),'2-0');
 assert.equal(map('transition-3',false),'2-1');
 assert.equal(map('transition-2'),'transition-2');
 assert.equal(map('1-2',false),map('1-2'));
});
