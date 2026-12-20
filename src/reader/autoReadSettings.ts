import type {HistoryStorage} from './readHistory';
export interface AutoReadSettings {enabled:boolean;columnMs:number;pageMs:number;distancePercent:number;smooth:boolean;hidePause:boolean}
const key='reader:autoSettings:v1';
export const defaultAutoReadSettings:AutoReadSettings={enabled:false,columnMs:1600,pageMs:3000,distancePercent:72,smooth:false,hidePause:false};
const number=(value:unknown,fallback:number,min:number,max:number)=>typeof value==='number'&&Number.isFinite(value)?Math.max(min,Math.min(max,Math.round(value))):fallback;
export function readAutoReadSettings(storage:HistoryStorage):AutoReadSettings {
  try{const data=JSON.parse(storage.getString(key) ?? '{}');if(!data||typeof data!=='object'||Array.isArray(data))return {...defaultAutoReadSettings};return {enabled:data.enabled===true,columnMs:number(data.columnMs,1600,300,5000),pageMs:number(data.pageMs,3000,800,10000),distancePercent:number(data.distancePercent,72,10,100),smooth:data.smooth===true,hidePause:data.hidePause===true};}catch{return {...defaultAutoReadSettings};}
}
export function saveAutoReadSettings(storage:HistoryStorage,value:AutoReadSettings):void {storage.set(key,JSON.stringify(value));}
