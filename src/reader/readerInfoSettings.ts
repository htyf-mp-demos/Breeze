import type {HistoryStorage} from './readHistory';
export interface ReaderInfoSettings {
  showPage:boolean;showNetwork:boolean;showBattery:boolean;showTime:boolean;
  vertical:'top'|'bottom';topInStatusBar:boolean;horizontal:'left'|'center'|'right';edge:number;opacity:number;fontSize:number;
}
export const defaultReaderInfoSettings:ReaderInfoSettings={showPage:true,showNetwork:true,showBattery:false,showTime:true,vertical:'bottom',topInStatusBar:false,horizontal:'left',edge:12,opacity:82,fontSize:12};
const key='reader:infoSettings:v1';
const bounded=(value:unknown,minimum:number,maximum:number,fallback:number)=>typeof value==='number'&&Number.isFinite(value)?Math.max(minimum,Math.min(maximum,Math.round(value))):fallback;
export function readReaderInfoSettings(storage:HistoryStorage):ReaderInfoSettings {
  try {
    const v=JSON.parse(storage.getString(key)??'{}');if(!v||typeof v!=='object'||Array.isArray(v))return {...defaultReaderInfoSettings};
    return {showPage:typeof v.showPage==='boolean'?v.showPage:true,showNetwork:typeof v.showNetwork==='boolean'?v.showNetwork:true,showBattery:typeof v.showBattery==='boolean'?v.showBattery:false,showTime:typeof v.showTime==='boolean'?v.showTime:true,vertical:v.vertical==='top'?'top':'bottom',topInStatusBar:typeof v.topInStatusBar==='boolean'?v.topInStatusBar:false,horizontal:v.horizontal==='center'||v.horizontal==='right'?v.horizontal:'left',edge:bounded(v.edge,0,48,12),opacity:bounded(v.opacity,20,100,82),fontSize:bounded(v.fontSize,10,20,12)};
  } catch {return {...defaultReaderInfoSettings};}
}
export function saveReaderInfoSettings(storage:HistoryStorage,value:ReaderInfoSettings):void {storage.set(key,JSON.stringify(value));}
export function networkLabel(state:{type:string;isConnected:boolean|null}|null):string {
  if(!state)return '网络未知';if(state.isConnected===false||state.type==='none')return '离线';
  switch(state.type){case 'wifi':return 'Wi-Fi';case 'cellular':return '移动网络';case 'ethernet':return '有线网络';case 'bluetooth':return '蓝牙网络';default:return '网络未知';}
}
/** Material Icons 字形与源阅读信息条的网络状态图标对应。 */
export function networkGlyph(state:{type:string;isConnected:boolean|null}|null):number {
  if(!state||state.isConnected===false||state.type==='none')return 57818; // signal_wifi_off
  switch(state.type){case 'wifi':return 58942;case 'cellular':return 57785;case 'ethernet':return 58152;case 'bluetooth':return 57767;case 'vpn':return 57562;case 'satellite':return 60218;default:return 57808;}
}
export function batteryGlyph(state:{batteryLevel?:number;batteryState?:string}|null):number {
  const value=state?.batteryLevel;if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>1)return 57764;
  if(state?.batteryState==='charging')return 57763;
  const level=Math.round(value*100);
  if(level>=95)return 57764;if(level>=80)return 60370;if(level>=60)return 60372;if(level>=50)return 60386;
  if(level>=30)return 60381;if(level>=20)return 60384;if(level>=10)return 60377;return 57756;
}
export function readerClock(date:Date):string{return `${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;}

/** 宿主返回 0..1；-1 和非数值表示设备无法提供电量。 */
export function batteryLabel(state:{batteryLevel?:number;batteryState?:string}|null):string {
  const level=state?.batteryLevel;
  if(typeof level!=='number'||!Number.isFinite(level)||level<0||level>1)return '电量未知';
  return `${state?.batteryState==='charging'?'⚡':'▰'} ${Math.round(level*100)}%`;
}
