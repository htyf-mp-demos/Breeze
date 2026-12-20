import type {HistoryStorage} from './readHistory';
export type ReaderBackground='auto'|'black'|'white'|'grey';
export type AppThemeMode='system'|'light'|'dark';
const themeKey='appearance:themeMode:v1';
/** 与源端主题选项一致；无设置或损坏时跟随系统。 */
export function readAppThemeMode(storage:HistoryStorage):AppThemeMode {const value=storage.getString(themeKey);return value==='light'||value==='dark'?value:'system';}
export function saveAppThemeMode(storage:HistoryStorage,value:AppThemeMode):void {storage.set(themeKey,value);}
export function isDarkTheme(mode:AppThemeMode,systemScheme:'light'|'dark'|null|undefined):boolean {return mode==='dark'||(mode==='system'&&systemScheme==='dark');}
export interface DisplaySettings {background:ReaderBackground;sidePadding:boolean;paddingPercent:number;filterEnabled:boolean;filterOpacityPercent:number;noAnimation:boolean;einkOptimization:boolean;einkDelayMs:number}
export const defaultDisplaySettings:DisplaySettings={background:'auto',sidePadding:false,paddingPercent:10,filterEnabled:true,filterOpacityPercent:50,noAnimation:false,einkOptimization:false,einkDelayMs:120};
const key='reader:displaySettings:v1';
export function readDisplaySettings(storage:HistoryStorage):DisplaySettings {
  try{const value=JSON.parse(storage.getString(key)??'{}');if(!value||typeof value!=='object'||Array.isArray(value))return {...defaultDisplaySettings};const background=value.background==='black'||value.background==='white'||value.background==='grey'?value.background:'auto';const paddingPercent=typeof value.paddingPercent==='number'&&Number.isFinite(value.paddingPercent)?Math.max(0,Math.min(30,Math.round(value.paddingPercent))):10;const einkDelayMs=typeof value.einkDelayMs==='number'&&Number.isFinite(value.einkDelayMs)?Math.max(50,Math.min(500,Math.round(value.einkDelayMs))):120;const filterOpacityPercent=typeof value.filterOpacityPercent==='number'&&Number.isFinite(value.filterOpacityPercent)?Math.max(0,Math.min(100,Math.round(value.filterOpacityPercent))):50;return {background,sidePadding:value.sidePadding===true,paddingPercent,filterEnabled:value.filterEnabled!==false,filterOpacityPercent,noAnimation:value.noAnimation===true,einkOptimization:value.einkOptimization===true,einkDelayMs};}catch{return {...defaultDisplaySettings};}
}
export function saveDisplaySettings(storage:HistoryStorage,value:DisplaySettings){storage.set(key,JSON.stringify(value));}
export function readerBackground(mode:ReaderBackground,dark:boolean):string{return mode==='black'||(mode==='auto'&&dark)?'#000000':mode==='grey'?'#2d2d2d':'#ffffff';}
export function constrainedReaderWidth(width:number,enabled:boolean,percent:number):number{return enabled?Math.max(1,width*(1-2*Math.max(0,Math.min(30,percent))/100)):width;}

/** 源端滤镜只在深色主题启用，与背景颜色选项无关。 */
export function readerFilterOpacity(settings:DisplaySettings,dark:boolean):number{return dark&&settings.filterEnabled?Math.max(0,Math.min(100,settings.filterOpacityPercent))/100:0;}
