import {detailActionType,detailListAction,detailSearchAction} from './detailMetadata';
import {parseDiscoverWeb} from '../plugin/discoverWeb';

type Action=Record<string,unknown>;
type Result={kind:'none'}|{kind:'error';message:string}|{kind:'web';page:{title:string;url:string}}|{kind:'search';source:string;keyword:string;extern:Action}|{kind:'list';source:string;scene:Action;title:string};
const object=(value:unknown):Action=>value&&typeof value==='object'&&!Array.isArray(value)?value as Action:{};

/** 解析下载详情的原始图源动作；空动作不改变当前页面。 */
export function planOfflineDetailAction(action:Action,fallbackSource:string,isAvailable:(source:string)=>boolean):Result {
  const type=detailActionType(action);
  if(!type||type==='none')return {kind:'none'};
  if(type==='openWeb'){
    const payload=object(action.payload),page=parseDiscoverWeb(payload);
    return page?{kind:'web',page}:String(payload.url??'').trim()?{kind:'error',message:'无效的网页链接'}:{kind:'none'};
  }
  const search=detailSearchAction(action,fallbackSource),list=detailListAction(action,fallbackSource);
  if(!search&&!list)return {kind:'error',message:`暂不支持操作：${type}`};
  const source=search?.source??list!.source;
  if(!isAvailable(source))return {kind:'error',message:'该图源当前不可用'};
  return search?{kind:'search',...search}:{kind:'list',...list!};
}
