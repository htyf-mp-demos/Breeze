export type RecommendedComic={source:string;id:string;title:string;cover:Record<string,unknown>};
/** 与源应用一致，按物理屏幕最短边判断平板，旋转时保持卡片宽度。 */
export function recommendationCardWidth(screenWidth:number,screenHeight:number):number{
 return (Math.min(screenWidth,screenHeight)>=600?200:150)*0.75;
}
const map=(x:unknown):Record<string,unknown>=>x&&typeof x==='object'&&!Array.isArray(x)?x as Record<string,unknown>:{};
const string=(x:unknown)=>x==null?'':String(x);
/** 图源提供 unifiedItem 时优先使用它；否则使用详情原始推荐对象。 */
export function detailRecommendations(normal:Record<string,unknown>):RecommendedComic[]{
 const input=Array.isArray(normal.recommend)?normal.recommend:[];
 return input.flatMap(value=>{const item=map(value),external=map(item.extern),raw=external.unifiedItem==null?item:map(external.unifiedItem),id=string(raw.id),title=string(raw.title);if(!id.trim()||title==='无数据')return [];return [{source:string(raw.source).trim(),id,title,cover:map(raw.cover)}];});
}
