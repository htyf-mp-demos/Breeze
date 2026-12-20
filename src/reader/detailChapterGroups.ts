import type {OnlineChapter} from './chapterAdapter';
export interface DetailChapterGroup {title:string;items:Array<{chapter:OnlineChapter;index:number}>}
/** 先整体倒序，再按组名首次出现排序；原索引用于阅读导航。 */
export function detailChapterGroups(chapters:readonly OnlineChapter[],reversed:boolean):DetailChapterGroup[]{
  const order=chapters.map((chapter,index)=>({chapter,index}));if(reversed)order.reverse();
  const groups:DetailChapterGroup[]=[],byTitle=new Map<string,DetailChapterGroup>();
  for(const item of order){const title=item.chapter.groupTitle.trim();let group=byTitle.get(title);if(!group){group={title,items:[]};byTitle.set(title,group);groups.push(group);}group.items.push(item);}
  return groups;
}

/** 折叠仅隐藏章节，保留组头与全部章节供下载。 */
export function detailChapterSections(groups:readonly DetailChapterGroup[],collapsed:ReadonlySet<string>){
  return groups.map(group=>({title:group.title,items:group.items,data:collapsed.has(group.title)?[]:group.items}));
}
