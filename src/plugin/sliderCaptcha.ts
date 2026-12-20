import type {ComicPluginRuntime} from './unifiedComicPlugin';

export interface SliderChallenge {token:string;bg:string;piece:string;y:number;width:number;height:number;size:number}
export type SliderTrackPoint=[number,number,number];
function object(value:unknown):Record<string,unknown>{return value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};}
function number(value:unknown,fallback:number):number{if(value==null || value==='')return fallback;const n=Number(value);return Number.isFinite(n)?n:fallback;}
function image(value:unknown):string {const raw=String(value ?? '').trim();const comma=raw.indexOf(',');const base64=(comma>=0&&raw.slice(0,comma).includes('base64')?raw.slice(comma+1):raw).replace(/\s/g,'');if(!base64)throw new Error('验证码图片为空');return base64;}

/** 取题透传已填写值；图像数据用于交由用户手动拖动。 */
export async function createSliderChallenge(plugin:ComicPluginRuntime,fnPath:string,values:Record<string,string>):Promise<SliderChallenge>{
  const result=object(await plugin.call(fnPath,[{...values,values:{...values},extern:{}}]));
  const token=String(result.token ?? '').trim(),width=number(result.w,320),height=number(result.h,180),size=number(result.s,52);
  if(!token)throw new Error('缺少滑块验证码 token');
  if(width<=0||height<=0||size<=0)throw new Error('滑块验证码尺寸无效');
  return {token,bg:image(result.bg),piece:image(result.piece),y:number(result.y,0),width,height,size};
}

/** 验证仅发送用户实际拖动轨迹；失败的 token 不得重用。 */
export async function verifySliderChallenge(plugin:ComicPluginRuntime,fnPath:string,challenge:SliderChallenge,x:number,track:SliderTrackPoint[]):Promise<string>{
  if(track.length<3)throw new Error('拖动轨迹不足');
  const result=object(await plugin.call(fnPath,[{token:challenge.token,x,track:track.map(point=>[...point]),extern:{}}]));
  const pass=String(result.pass ?? '').trim();if(!pass)throw new Error('滑块验证失败');return pass;
}
