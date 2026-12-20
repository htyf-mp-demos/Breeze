import type {ComicPreference} from '../reader/comicPreference';

type JsonObject=Record<string,unknown>;
type Mapping={source:string;target:string;accept:(value:unknown)=>boolean;toTarget?:(value:unknown)=>unknown;toSource?:(value:unknown)=>unknown};
const bool=(value:unknown)=>typeof value==='boolean';
const number=(min:number,max:number)=>(value:unknown)=>typeof value==='number'&&Number.isInteger(value)&&value>=min&&value<=max;
const oneOf=(...items:unknown[])=>(value:unknown)=>items.includes(value);
const entries:Mapping[]=[
  {source:'readMode',target:'mode',accept:oneOf(0,1,2),toTarget:v=>['column','ltr','rtl'][v as number],toSource:v=>['column','ltr','rtl'].indexOf(v as string)},
  {source:'doublePageMode',target:'double',accept:bool}, {source:'doublePageLeadingBlank',target:'leadingBlank',accept:bool},
  {source:'showChapterTransitionCard',target:'showChapterTransitionCard',accept:bool},
  {source:'doublePageSeamless',target:'doublePageSeamless',accept:bool},{source:'showStatusBar',target:'showStatusBar',accept:bool},
  {source:'comicReadTopContainer',target:'notchAdaptation',accept:bool},
  {source:'autoDoublePageInLandscape',target:'autoDoubleLandscape',accept:bool},
  {source:'tapPageTurnMode',target:'tapMode',accept:oneOf('fullScreen','leftHand','rightHand')},{source:'tapPageTurnInWebtoon',target:'tapInColumn',accept:bool},
  {source:'autoScroll',target:'auto.enabled',accept:bool},{source:'autoScrollSmooth',target:'auto.smooth',accept:bool},{source:'autoScrollHidePauseButton',target:'auto.hidePause',accept:bool},
  {source:'autoScrollColumnIntervalMs',target:'auto.columnMs',accept:number(300,5000)},{source:'autoScrollPageIntervalMs',target:'auto.pageMs',accept:number(800,10000)},{source:'autoScrollColumnDistancePercent',target:'auto.distancePercent',accept:number(10,100)},
  {source:'preloadImageCount',target:'preload.images',accept:number(2,10)},{source:'preloadChapterCount',target:'preload.chapters',accept:number(1,3)},
  {source:'readerBackgroundMode',target:'display.background',accept:oneOf('auto','black','white','grey')},{source:'sidePaddingEnabled',target:'display.sidePadding',accept:bool},
  {source:'sidePaddingPercent',target:'display.paddingPercent',accept:number(0,30)},{source:'readFilterEnabled',target:'display.filterEnabled',accept:bool},
  {source:'readFilterOpacityPercent',target:'display.filterOpacityPercent',accept:number(0,100)},{source:'noAnimation',target:'display.noAnimation',accept:bool},
  {source:'einkOptimization',target:'display.einkOptimization',accept:bool},{source:'einkDelayMs',target:'display.einkDelayMs',accept:number(50,500)},
  {source:'pageInfoShowPage',target:'info.showPage',accept:bool},{source:'pageInfoShowNetwork',target:'info.showNetwork',accept:bool},
  {source:'pageInfoShowBattery',target:'info.showBattery',accept:bool},{source:'pageInfoShowTime',target:'info.showTime',accept:bool},
  {source:'pageInfoVerticalPosition',target:'info.vertical',accept:oneOf('top','bottom')},{source:'pageInfoTopInStatusBar',target:'info.topInStatusBar',accept:bool},
  {source:'pageInfoHorizontalPosition',target:'info.horizontal',accept:oneOf('left','center','right')},{source:'pageInfoEdgePadding',target:'info.edge',accept:number(0,48)},
  {source:'pageInfoOpacityPercent',target:'info.opacity',accept:number(20,100)},{source:'pageInfoFontSize',target:'info.fontSize',accept:number(10,20)},
];
function set(target:JsonObject,path:string,value:unknown):void {
  const [first,second]=path.split('.');if(!second){target[first]=value;return;}
  const current=(target[first]??={}) as JsonObject;current[second]=value;
}
function get(target:JsonObject,path:string):unknown {
  const [first,second]=path.split('.'),value=target[first];return second&&value&&typeof value==='object'&&!Array.isArray(value)?(value as JsonObject)[second]:second?undefined:value;
}
/** 稀疏映射；无法无损表示的字段返回给调用方，不悄悄删除。 */
export function sourcePreferenceToTarget(patch:JsonObject):{preference:ComicPreference;unmapped:JsonObject}{
  const result:JsonObject={},unmapped={...patch};
  for(const mapping of entries){const value=patch[mapping.source];if(value===undefined||!mapping.accept(value))continue;set(result,mapping.target,mapping.toTarget?mapping.toTarget(value):value);delete unmapped[mapping.source];}
  // 源端是两个稀疏开关；只有两个都显式给出且互不冲突时才可无损转换。
  const zoom=patch.doubleTapZoom,menu=patch.doubleTapOpenMenu;
  if(typeof zoom==='boolean'&&typeof menu==='boolean'&&!(zoom&&menu)){
    result.doubleTapMode=zoom?'zoom':menu?'menu':'off';delete unmapped.doubleTapZoom;delete unmapped.doubleTapOpenMenu;
  }
  return {preference:result as ComicPreference,unmapped};
}
/** 合并到原始源 patch，保留目标无法表示的源字段。 */
export function targetPreferenceToSource(preference:ComicPreference,original:JsonObject={}):JsonObject {
  const source={...original},value=preference as JsonObject;
  if(value.doubleTapMode!==undefined){
    if(!oneOf('off','zoom','menu')(value.doubleTapMode))throw new Error('本漫双击设置无效');
    source.doubleTapZoom=value.doubleTapMode==='zoom';source.doubleTapOpenMenu=value.doubleTapMode==='menu';
  }
  for(const [key,item] of Object.entries(value)){
    if(item===undefined)continue;
    if(key==='doubleTapMode')continue;
    const direct=entries.some(mapping=>mapping.target===key),nested=entries.filter(mapping=>mapping.target.startsWith(`${key}.`));
    if(direct)continue;
    if(!nested.length||!item||typeof item!=='object'||Array.isArray(item))throw new Error(`本漫设置 ${key} 无法映射`);
    for(const field of Object.keys(item as JsonObject))if(!nested.some(mapping=>mapping.target===`${key}.${field}`))throw new Error(`本漫设置 ${key}.${field} 无法映射`);
  }
  for(const mapping of entries){const current=get(value,mapping.target);if(current===undefined)continue;
    const converted=mapping.toSource?mapping.toSource(current):current;if(!mapping.accept(converted))throw new Error(`本漫设置 ${mapping.target} 无效`);source[mapping.source]=converted;}
  return source;
}
