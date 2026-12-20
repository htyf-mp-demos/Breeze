import {buildDoublePageSlots} from './slots';
import {slotForStoredPage,storedPageForSlot} from './readerLayout';
import type {ReadSnapshot,ReadPage} from './readSnapshot';
export interface StreamChapter {index:number;snapshot:ReadSnapshot}
export type StreamSlot={kind:'page';chapter:StreamChapter;localSlot:number;pages:(ReadPage|undefined)[]}|{kind:'transition';chapter:StreamChapter;previous:StreamChapter}|{kind:'boundary';direction:'previous'|'next';chapter:StreamChapter;nextIndex:number;nextTitle:string;previousTitle?:string};
export type StreamObservation={kind:'transition'}|{kind:'page';page:number;chapterIndex:number;snapshot:ReadSnapshot};
/** 过渡项没有图片页或章节进度，不应成为历史记录。 */
export function observeStreamSlot(slot:StreamSlot,doublePage:boolean,leadingBlank:boolean):StreamObservation {
  if(slot.kind!=='page')return {kind:'transition'};
  return {kind:'page',page:storedPageForSlot(slot.localSlot,doublePage,leadingBlank),chapterIndex:slot.chapter.index,snapshot:slot.chapter.snapshot};
}
/** 章节过渡独占槽位，双页和首页留白在每一章单独计算。 */
export function buildChapterStream(chapters:readonly StreamChapter[],doublePage:boolean,leadingBlank:boolean,catalog?:readonly {name:string}[],showCards=true):StreamSlot[] {
  const result:StreamSlot[]=[];
  const first=chapters[0];
  if(showCards&&first&&first.index>0&&catalog?.[first.index-1])result.push({kind:'boundary',direction:'previous',chapter:first,nextIndex:first.index,nextTitle:first.snapshot.epName,previousTitle:catalog[first.index-1].name});
  chapters.forEach((chapter,index)=>{
    if(showCards&&index)result.push({kind:'transition',chapter,previous:chapters[index-1]});
    const pages=chapter.snapshot.docs;
    const slots=doublePage?buildDoublePageSlots(pages.map(value=>({type:'image' as const,value})),leadingBlank).map(slot=>slot.type==='images'?[slot.left?.entry.value,slot.right?.entry.value]:[]):pages.map(page=>[page]);
    slots.forEach((item,localSlot)=>result.push({kind:'page',chapter,localSlot,pages:item}));
  });
  const last=chapters.at(-1),nextIndex=(last?.index ?? -1)+1;
  if(showCards&&last&&catalog?.[nextIndex])result.push({kind:'boundary',direction:'next',chapter:last,nextIndex,nextTitle:catalog[nextIndex].name});
  return result;
}
/** 初始位置只按当前章节的图片槽位换算，不包含首尾过渡项。 */
export function initialChapterSlot(slots:readonly StreamSlot[],chapterIndex:number,page:number,doublePage:boolean,leadingBlank:boolean):number {
  const positions=slots.map((slot,index)=>slot.kind==='page'&&slot.chapter.index===chapterIndex?index:-1).filter(index=>index>=0);
  return positions[slotForStoredPage(page,doublePage,leadingBlank,positions.length)] ?? 0;
}
/** 列表键与全局位置无关，向前插入章节时可保持可见项锚点。 */
export function chapterStreamSlotKey(slot:StreamSlot):string{return slot.kind==='transition'?`transition-${slot.chapter.index}`:slot.kind==='boundary'?`transition-${slot.nextIndex}`:`${slot.chapter.index}-${slot.localSlot}`;}
/** 可见项事件可能来自插入前的索引；使用事件携带的槽位身份，不能重新按索引取值。 */
export function visibleChapterSlots(items:readonly {index?:number|null;item:StreamSlot}[]):{index:number;item:StreamSlot}[] {
  return items.filter((entry):entry is {index:number;item:StreamSlot}=>entry.index!=null).slice().sort((a,b)=>a.index-b.index);
}
/** 条漫源端取有序可见槽位的中间项；偶数项时取后一个。 */
export function middleVisibleChapterSlot(items:readonly {index:number;item:StreamSlot}[]):StreamSlot|null {
  return items.length?items[Math.floor(items.length/2)].item:null;
}

/** 普通滚动和恢复完成后使用同一套边界判断；旧可见项按稳定键匹配当前列表。 */
export function columnVisibleBoundaries(visible:readonly {index:number;item:StreamSlot}[],slots:readonly StreamSlot[]):{previous:boolean;next:boolean} {
  if(!visible.length)return {previous:false,next:false};
  const middle=middleVisibleChapterSlot(visible)!;
  const lastKey=chapterStreamSlotKey(visible[visible.length-1].item);
  const lastIndex=slots.findIndex(slot=>chapterStreamSlotKey(slot)===lastKey);
  return {previous:middle.kind==='boundary'&&middle.direction==='previous',next:(middle.kind==='boundary'&&middle.direction==='next')||(lastIndex>=0&&lastIndex>=slots.length-2)};
}

export interface StreamPosition {chapters:readonly StreamChapter[];currentKey:string}
export interface StreamSeed {chapters:readonly StreamChapter[];targetKey:string}
/**
 * 按原版 ReaderSeamlessCubit 的章节与主图锚点重建显示槽。
 * 翻页模式变更时衔接卡保留原键。首页留白可能使主图位于右侧。
 */
export function remapStreamPosition(position:StreamPosition,fromDouble:boolean,toDouble:boolean,fromBlank:boolean,toBlank:boolean,catalog:readonly {name:string}[],showCards=true):StreamSeed|null {
  const before=buildChapterStream(position.chapters,fromDouble,fromBlank,catalog);
  const anchor=before.find(slot=>chapterStreamSlotKey(slot)===position.currentKey);
  if(!anchor)return null;
  if(anchor.kind!=='page'){
    if(showCards)return {chapters:position.chapters,targetKey:position.currentKey};
    // 关闭时优先衔接下一章首页。尾部尚未加载的边界回落到上一章末页。
    const nextIndex=anchor.kind==='transition'?anchor.chapter.index:anchor.nextIndex;
    const pages=buildChapterStream(position.chapters,toDouble,toBlank,catalog,false);
    const target=pages.find(slot=>slot.chapter.index===nextIndex)??pages.at(-1);
    return target?{chapters:position.chapters,targetKey:chapterStreamSlotKey(target)}:null;
  }
  const page=storedPageForSlot(anchor.localSlot,fromDouble,fromBlank);
  const target=slotForStoredPage(page,toDouble,toBlank,anchor.chapter.snapshot.docs.length);
  return seedChapterSlot(position,anchor.chapter.index,target,toDouble,toBlank,catalog);
}

/** 自动旋转及手动切换单双页共用相同的定位规则。 */
export function mapStreamDoublePageToggle(position:StreamPosition,toDouble:boolean,leadingBlank:boolean,catalog:readonly {name:string}[]):StreamSeed|null {
 return remapStreamPosition(position,!toDouble,toDouble,leadingBlank,leadingBlank,catalog);
}

/** 进度条只针对当前章节，但跳转时保留连续流中已加载的相邻章节。 */
export function seedChapterSlot(position:StreamPosition,chapterIndex:number,localSlot:number,doublePage:boolean,leadingBlank:boolean,catalog:readonly {name:string}[]):StreamSeed|null {
  const slots=buildChapterStream(position.chapters,doublePage,leadingBlank,catalog).filter((slot):slot is Extract<StreamSlot,{kind:'page'}>=>slot.kind==='page'&&slot.chapter.index===chapterIndex);
  if(!slots.length||!Number.isFinite(localSlot))return null;
  const index=Math.max(0,Math.min(slots.length-1,Math.trunc(localSlot)));
  return {chapters:position.chapters,targetKey:chapterStreamSlotKey(slots[index])};
}
