import type {BridgeRoute} from './bridgeTasks';
export interface PluginLocale {languageTag:string;languageCode:string}
export interface PluginToast {title:string;description?:string;type:'info'|'success'|'warning'|'error';duration:number}
export interface DartToolHost {appVersion:string;locales:()=>readonly PluginLocale[];timeZone:()=>string;offsetMinutes:()=>number;showToast?:(options:PluginToast)=>Promise<void>}
/** 图源桥采用源 Dart 的 JSON 字符串返回值，时区偏移以东为正。 */
export function createDartToolRoutes(host:DartToolHost):ReadonlyMap<string,BridgeRoute>{
 return new Map<string,BridgeRoute>([
  ['dart.getAppVersion',()=>JSON.stringify(host.appVersion)],
  ['dart.getLocaleInfo',()=>{
   const locales=host.locales(),system=locales.find(x=>['zh','en'].includes(x.languageCode.toLowerCase()))??locales[0];
   const raw=system?.languageTag||'en-US',language=system?.languageCode.toLowerCase()==='zh'?'zh':'en',locale=language==='zh'?'zh-CN':'en-US';
   const offset=host.offsetMinutes(),sign=offset<0?'-':'+',amount=Math.abs(offset),formatted=`${sign}${String(Math.floor(amount/60)).padStart(2,'0')}:${String(amount%60).padStart(2,'0')}`;
   const zone=host.timeZone();return JSON.stringify({language,locale,systemLocale:raw,timezoneOffset:formatted,timezoneOffsetMinutes:offset,timezoneName:zone,timeZone:zone,timeZoneIANA:zone});
  }],
  ['flutter.showToast',async(args,signal)=>{
   const value=typeof args[0]==='string'?JSON.parse(args[0]):args[0];
   if(!value||typeof value!=='object'||Array.isArray(value))throw new TypeError('提示内容必须是对象');
   const data=value as Record<string,unknown>,message=typeof data.message==='string'?data.message:'',title=typeof data.title==='string'?data.title:'',level=data.level;
   const type=level==='success'||level==='warning'||level==='error'?level:'info';
   const seconds=typeof data.seconds==='number'&&Number.isInteger(data.seconds)?data.seconds:(type==='error'?5:2);
   if(!host.showToast)throw new Error('宿主提示功能不可用');
   if(!signal.aborted)await host.showToast({title:title||message||'提示',...(title&&message?{description:message}:{}),type,duration:seconds*1000});
   return '';
  }],
 ]);
}
