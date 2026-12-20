import type {HistoryStorage} from './readHistory';
export interface PreloadSettings {images:number;chapters:number}
export const defaultPreloadSettings:PreloadSettings={images:3,chapters:1};
const key='reader:preloadSettings:v1';
function clamp(value:unknown,defaultValue:number,min:number,max:number){return typeof value==='number'&&Number.isFinite(value)?Math.max(min,Math.min(max,Math.round(value))):defaultValue;}
export function readPreloadSettings(storage:HistoryStorage):PreloadSettings {
  try{const data=JSON.parse(storage.getString(key)??'{}');if(!data||typeof data!=='object'||Array.isArray(data))return {...defaultPreloadSettings};return {images:clamp(data.images,3,2,10),chapters:clamp(data.chapters,1,1,3)};}catch{return {...defaultPreloadSettings};}
}
export function savePreloadSettings(storage:HistoryStorage,settings:PreloadSettings){storage.set(key,JSON.stringify(settings));}
