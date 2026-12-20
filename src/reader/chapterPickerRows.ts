import type {OnlineChapter} from './chapterAdapter';
export type ChapterPickerRow={kind:'group';title:string;key:string}|{kind:'chapter';chapter:OnlineChapter;chapterIndex:number;key:string};

/** 组按首次出现顺序排列；保留原索引，避免交错分组后跳到错误章节。 */
export function chapterPickerRows(chapters:readonly OnlineChapter[],reversed=false):ChapterPickerRow[] {
  const groups=new Map<string,Array<{chapter:OnlineChapter;chapterIndex:number}>>();
  const ordered=chapters.map((chapter,chapterIndex)=>({chapter,chapterIndex}));
  if(reversed)ordered.reverse();
  ordered.forEach(({chapter,chapterIndex})=>{const title=chapter.groupTitle.trim();const group=groups.get(title);if(group)group.push({chapter,chapterIndex});else groups.set(title,[{chapter,chapterIndex}]);});
  if(groups.size<=1)return ordered.map(({chapter,chapterIndex})=>({kind:'chapter',chapter,chapterIndex,key:`chapter-${chapterIndex}`}));
  const rows:ChapterPickerRow[]=[];
  for(const [title,items] of groups){rows.push({kind:'group',title,key:`group-${rows.length}`});for(const {chapter,chapterIndex} of items)rows.push({kind:'chapter',chapter,chapterIndex,key:`chapter-${chapterIndex}`});}
  return rows;
}
export function chapterPickerCurrentRow(rows:readonly ChapterPickerRow[],chapterIndex:number):number {
  return rows.findIndex(row=>row.kind==='chapter'&&row.chapterIndex===chapterIndex);
}
/** 尚未测量到目标行时，从当前偏移继续向前探测，避免反复跳回同一估计位置。 */
export function nextPickerProbeOffset(currentOffset:number,highestMeasured:number,targetIndex:number,averageLength:number,viewportHeight:number):number {
  const current=Number.isFinite(currentOffset)?Math.max(0,currentOffset):0;
  const average=Number.isFinite(averageLength)&&averageLength>0?averageLength:52;
  const viewport=Number.isFinite(viewportHeight)?Math.max(0,viewportHeight):0;
  const remaining=Math.max(1,targetIndex-Math.max(-1,highestMeasured));
  return current+Math.max(viewport*.5,remaining*average*.75);
}

/** 固定高度面板中，目录列表须扣除标题、操作区和面板把手的高度。 */
export function chapterPickerListHeight(container:number,header:number,footer:number):number|undefined {
  if(![container,header,footer].every(value=>Number.isFinite(value)&&value>0))return undefined;
  return Math.max(0,container*0.7-header-footer-28);
}
