import type {HistoryStorage} from './readHistory';
export type EinkRefreshMode='none'|'whiteFlash'|'fullFlash';
export interface EinkSettings {enabled:boolean;detectionHandled:boolean;noRouteTransition:boolean;noScrollBounce:boolean;noLoadingSpinner:boolean;refreshMode:EinkRefreshMode;autoRefreshTurns:number;showRefreshButton:boolean}
export const defaultEinkSettings:EinkSettings={enabled:false,detectionHandled:false,noRouteTransition:true,noScrollBounce:true,noLoadingSpinner:true,refreshMode:'fullFlash',autoRefreshTurns:5,showRefreshButton:true};
const key='reader:einkSettings:v1';
export function readEinkSettings(storage:HistoryStorage):EinkSettings {
 try {const v=JSON.parse(storage.getString(key)??'{}');if(!v||typeof v!=='object'||Array.isArray(v))return {...defaultEinkSettings};return {enabled:v.enabled===true,detectionHandled:typeof v.detectionHandled==='boolean'?v.detectionHandled:typeof v.enabled==='boolean',noRouteTransition:v.noRouteTransition!==false,noScrollBounce:v.noScrollBounce!==false,noLoadingSpinner:v.noLoadingSpinner!==false,refreshMode:v.refreshMode==='none'||v.refreshMode==='whiteFlash'?v.refreshMode:'fullFlash',autoRefreshTurns:typeof v.autoRefreshTurns==='number'&&Number.isFinite(v.autoRefreshTurns)?Math.max(0,Math.min(50,Math.round(v.autoRefreshTurns))):5,showRefreshButton:v.showRefreshButton!==false};}catch{return {...defaultEinkSettings};}
}
export function saveEinkSettings(storage:HistoryStorage,value:EinkSettings):void{storage.set(key,JSON.stringify(value));}
export function einkStages(mode:EinkRefreshMode):readonly ('white'|'black')[]{return mode==='none'?[]:mode==='whiteFlash'?['white']:['white','black','white'];}
/** 当前槽位改变计次，连续滚动时只更新基准，不计次；手动刷新会清零。 */
export class EinkTurnCounter {
 private previous:string|null=null;private count=0;
 observe(key:string,rolling:boolean,settings:EinkSettings):boolean {
  if(key===this.previous)return false;const hadPrevious=this.previous!==null;this.previous=key;
  if(!hadPrevious||rolling||!settings.enabled||settings.refreshMode==='none'||settings.autoRefreshTurns<=0)return false;
  this.count++;if(this.count<settings.autoRefreshTurns)return false;this.count=0;return true;
 }
 resetCount():void{this.count=0;}
 reset():void{this.previous=null;this.count=0;}
}

const einkMarkers=['boyue','likebook','byread','boeye','onyx','boox','mornsen','supernote','reinkstone','remarkable','ireader'];
/** 与源端一致，仅 Android 按厂商、型号及设备标识识别。 */
export function isEinkDevice(platform:string,fields:readonly string[]):boolean {
 return platform==='android'&&einkMarkers.some(marker=>fields.join(' ').toLowerCase().includes(marker));
}
