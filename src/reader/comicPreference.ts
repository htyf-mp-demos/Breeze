import type {HistoryStorage} from './readHistory';
import type {AutoReadSettings} from './autoReadSettings';
import type {TapPageTurnMode} from './gesture';
import type {DisplaySettings} from './displaySettings';
import type {PreloadSettings} from './preloadSettings';
import type {DoubleTapMode} from './tapCoordinator';
import type {ReaderInfoSettings} from './readerInfoSettings';
export interface ComicPreference {
  mode?:'column'|'ltr'|'rtl';double?:boolean;leadingBlank?:boolean;doublePageSeamless?:boolean;showChapterTransitionCard?:boolean;tapMode?:TapPageTurnMode;
  auto?:Partial<AutoReadSettings>;
  display?:Partial<DisplaySettings>;
  preload?:Partial<PreloadSettings>;
  info?:Partial<ReaderInfoSettings>;
  tapInColumn?:boolean;doubleTapMode?:DoubleTapMode;showStatusBar?:boolean;autoDoubleLandscape?:boolean;notchAdaptation?:boolean;
}
const prefix='reader:comicPreference:v1:';
const keyFor=(source:string,comicId:string)=>prefix+JSON.stringify([source.trim(),comicId]);
/** 只保留可覆盖且有效的字段，防止坏记录污染全局设置。 */
export function readComicPreference(storage:HistoryStorage,source:string,comicId:string):ComicPreference {
  if(!source.trim()||!comicId)return {};
  try {
    const v=JSON.parse(storage.getString(keyFor(source,comicId))??'{}');if(!v||typeof v!=='object'||Array.isArray(v)||v.__sync?.deleted===true)return {};
    const result:ComicPreference={};
    if(v.mode==='column'||v.mode==='ltr'||v.mode==='rtl')result.mode=v.mode;
    for(const key of ['double','leadingBlank','doublePageSeamless','showChapterTransitionCard','showStatusBar','autoDoubleLandscape','notchAdaptation'] as const)if(typeof v[key]==='boolean')result[key]=v[key];
    if(v.tapMode==='fullScreen'||v.tapMode==='leftHand'||v.tapMode==='rightHand')result.tapMode=v.tapMode;
    if(typeof v.tapInColumn==='boolean')result.tapInColumn=v.tapInColumn;
    if(v.doubleTapMode==='off'||v.doubleTapMode==='zoom'||v.doubleTapMode==='menu')result.doubleTapMode=v.doubleTapMode;
    if(v.info&&typeof v.info==='object'&&!Array.isArray(v.info)){
      const info:Partial<ReaderInfoSettings>={};
      for(const key of ['showPage','showNetwork','showBattery','showTime','topInStatusBar'] as const)if(typeof v.info[key]==='boolean')info[key]=v.info[key];
      if(v.info.vertical==='top'||v.info.vertical==='bottom')info.vertical=v.info.vertical;
      if(v.info.horizontal==='left'||v.info.horizontal==='center'||v.info.horizontal==='right')info.horizontal=v.info.horizontal;
      for(const [key,min,max] of [['edge',0,48],['opacity',20,100],['fontSize',10,20]] as const){const n=v.info[key];if(typeof n==='number'&&Number.isFinite(n))info[key]=Math.max(min,Math.min(max,Math.round(n)));}
      if(Object.keys(info).length)result.info=info;
    }
    if(v.preload&&typeof v.preload==='object'&&!Array.isArray(v.preload)){
      const p:Partial<PreloadSettings>={};
      for(const [key,min,max] of [['images',2,10],['chapters',1,3]] as const){const n=v.preload[key];if(typeof n==='number'&&Number.isFinite(n))p[key]=Math.max(min,Math.min(max,Math.round(n)));}
      if(Object.keys(p).length)result.preload=p;
    }
    if(v.display&&typeof v.display==='object'&&!Array.isArray(v.display)){
      const d:Partial<DisplaySettings>={};
      if(['auto','black','white','grey'].includes(v.display.background))d.background=v.display.background;
      for(const key of ['sidePadding','filterEnabled','noAnimation','einkOptimization'] as const)if(typeof v.display[key]==='boolean')d[key]=v.display[key];
      for(const [key,min,max] of [['paddingPercent',0,30],['filterOpacityPercent',0,100],['einkDelayMs',50,500]] as const){const n=v.display[key];if(typeof n==='number'&&Number.isFinite(n))d[key]=Math.max(min,Math.min(max,Math.round(n)));}
      if(Object.keys(d).length)result.display=d;
    }
    if(v.auto&&typeof v.auto==='object'&&!Array.isArray(v.auto)){
      const a:Partial<AutoReadSettings>={};
      for(const key of ['enabled','smooth','hidePause'] as const)if(typeof v.auto[key]==='boolean')a[key]=v.auto[key];
      for(const [key,min,max] of [['columnMs',300,5000],['pageMs',800,10000],['distancePercent',10,100]] as const){const n=v.auto[key];if(typeof n==='number'&&Number.isFinite(n))a[key]=Math.max(min,Math.min(max,Math.round(n)));}
      if(Object.keys(a).length)result.auto=a;
    }
    return result;
  } catch{return {};}
}
/** 双击动作优先缩放；菜单开关仍独立影响单击是否允许打开操作栏。 */
export function resolveComicDoubleTapSettings(storage:HistoryStorage,source:string,comicId:string,globalMode:DoubleTapMode,preference:ComicPreference=readComicPreference(storage,source,comicId)):{mode:DoubleTapMode;menuEnabled:boolean} {
  const explicit=preference.doubleTapMode;
  if(explicit)return {mode:explicit,menuEnabled:explicit==='menu'};
  let zoom=globalMode==='zoom',menu=globalMode==='menu';
  if(!source.trim()||!comicId)return {mode:globalMode,menuEnabled:menu};
  try{
    const raw=JSON.parse(storage.getString(keyFor(source,comicId))??'{}');
    if(raw?.__sync?.deleted!==true&&raw?.__sourcePatch&&typeof raw.__sourcePatch==='object'&&!Array.isArray(raw.__sourcePatch)){
      const patch=raw.__sourcePatch;
      if(typeof patch.doubleTapZoom==='boolean')zoom=patch.doubleTapZoom;
      if(typeof patch.doubleTapOpenMenu==='boolean')menu=patch.doubleTapOpenMenu;
    }
  }catch{/* 损坏记录继承全局。 */}
  return {mode:zoom?'zoom':menu?'menu':'off',menuEnabled:menu};
}
export function resolveComicDoubleTapMode(storage:HistoryStorage,source:string,comicId:string,globalMode:DoubleTapMode,preference?:ComicPreference):DoubleTapMode{return resolveComicDoubleTapSettings(storage,source,comicId,globalMode,preference).mode;}
/** 本漫存在可用覆盖或仍需同步的源端字段时，允许恢复全局设置。 */
export function hasComicPreference(storage:HistoryStorage,source:string,comicId:string):boolean {
  if(!source.trim()||!comicId)return false;
  if(Object.keys(readComicPreference(storage,source,comicId)).length>0)return true;
  try {
    const raw=JSON.parse(storage.getString(keyFor(source,comicId))??'{}');
    return raw?.__sync?.deleted!==true&&!!raw?.__sourcePatch&&typeof raw.__sourcePatch==='object'&&!Array.isArray(raw.__sourcePatch)&&Object.keys(raw.__sourcePatch).length>0;
  } catch{return false;}
}
export function writeComicPreference(storage:HistoryStorage,source:string,comicId:string,patch:ComicPreference):void {
  if(!source.trim()||!comicId)throw new Error('漫画信息不完整');
  const current=readComicPreference(storage,source,comicId);
  const next={...current,...patch,...(patch.auto?{auto:{...current.auto,...patch.auto}}:{}),...(patch.display?{display:{...current.display,...patch.display}}:{}),...(patch.preload?{preload:{...current.preload,...patch.preload}}:{}),...(patch.info?{info:{...current.info,...patch.info}}:{})};
  let sourcePatch:Record<string,unknown>|undefined;
  try{const raw=JSON.parse(storage.getString(keyFor(source,comicId))??'{}');if(raw?.__sync?.deleted!==true&&raw?.__sourcePatch&&typeof raw.__sourcePatch==='object'&&!Array.isArray(raw.__sourcePatch))sourcePatch=raw.__sourcePatch;}catch{/* 已有坏记录沿用原有读取兜底。 */}
  storage.set(keyFor(source,comicId),JSON.stringify({...next,...(sourcePatch?{__sourcePatch:sourcePatch}:{}),__sync:{updatedAt:new Date().toISOString(),deleted:false}}));
}
export function clearComicPreference(storage:HistoryStorage,source:string,comicId:string):void {
  if(source.trim()&&comicId&&storage.getString(keyFor(source,comicId)))storage.set(keyFor(source,comicId),JSON.stringify({__sync:{updatedAt:new Date().toISOString(),deleted:true}}));
}

/** 已记录更新时间的本漫偏好；旧记录没有可靠时间时不能参与 LWW。 */
export function readComicPreferenceSync(storage:HistoryStorage,source:string,comicId:string):{preference:ComicPreference;updatedAt:string;deleted:boolean}|null {
  if(!source.trim()||!comicId)return null;
  try{
    const raw=JSON.parse(storage.getString(keyFor(source,comicId))??'{}'),meta=raw?.__sync;
    if(!meta||typeof meta.updatedAt!=='string'||!Number.isFinite(Date.parse(meta.updatedAt))||typeof meta.deleted!=='boolean')return null;
    return {preference:meta.deleted?{}:readComicPreference(storage,source,comicId),updatedAt:meta.updatedAt,deleted:meta.deleted};
  }catch{return null;}
}
