import {PluginInvocationError} from './bundleDispatcher';
import type {ComicPluginRuntime} from './unifiedComicPlugin';
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const text=(v:unknown)=>v==null?'':String(v);
export type FavoriteAction='add'|'removeAll'|'move'|'removeFromTarget';
export type FavoritePrompt=(input:Record<string,unknown>)=>Promise<Record<string,unknown>|null>;
export type FavoriteResult={status:'completed'|'partial'|'cancelled';favorited:boolean|null;committed:boolean;message:string};
export class FavoriteUnsupportedError extends Error {}

/** 执行源端收藏交互协议；只有明确缺少工作流函数时才回退旧协议。 */
export async function runFavoriteWorkflow(options:{plugin:ComicPluginRuntime;comicId:string;currentFavorite:boolean;action:FavoriteAction;allowLegacy:boolean;unsupportedReason?:string;targetId?:string;targetName?:string;prompt:FavoritePrompt}):Promise<FavoriteResult>{
 const {plugin,comicId,action,currentFavorite,prompt}=options;
 const target:Record<string,string>={};if(options.targetId?.trim())target.id=options.targetId.trim();if(options.targetName?.trim())target.name=options.targetName.trim();
 let response:unknown;
 try{response=await plugin.call('startFavoriteAction',[{comicId,action,currentFavorite,...(Object.keys(target).length?{context:{target}}:{}),extern:{}}]);}
 catch(error){
  const message=(error instanceof PluginInvocationError?error.rawMessage:error instanceof Error?error.message:String(error)).toLowerCase();
  if(!message.includes('startfavoriteaction')||!(/not a function|target is not function|function path not found|missing function|undefined/.test(message)))throw error;
  if(!options.allowLegacy||!['add','removeAll'].includes(action))throw new FavoriteUnsupportedError(options.unsupportedReason||'该图源不支持云收藏');
  const legacy=obj(await plugin.call('toggleFavorite',[{comicId,currentFavorite,extern:{}}]));
  if(typeof legacy.favorited!=='boolean')throw new Error('图源未返回有效的收藏状态');
  if(action==='add'&&legacy.favorited&&legacy.nextStep==='selectFolder'){
   const result=obj(await plugin.call('listFavoriteFolders',[{extern:{}}]));const items=Array.isArray(result.items)?result.items.map(obj).filter(item=>text(item.id)):[];
   if(items.length){const chosen=await prompt({type:'select',title:'选择收藏夹',required:true,options:items.map(item=>({id:text(item.id),label:text(item.name??item.label)}))});const value=text(chosen?.value);const folder=items.find(item=>text(item.id)===value);if(folder)await plugin.call('moveFavoriteToFolder',[{comicId,folderId:value,folderName:text(folder.name??folder.label),extern:{}}]);}
  }
  return {status:'completed',favorited:legacy.favorited,committed:true,message:''};
 }
 for(let step=0;step<16;step++){
  const root=obj(response),wrapped=obj(root.data),payload=wrapped.status!=null?wrapped:root;
  const status=text(payload.status),message=text(payload.message),favorited=typeof payload.favorited==='boolean'?payload.favorited:null,committed=payload.committed===true;
  if(status==='completed'){if(favorited===null)throw new Error('图源未返回有效的收藏状态');return {status,favorited,committed,message};}
  if(status==='partial'||status==='cancelled')return {status,favorited,committed,message};
  if(status!=='awaitingInput')throw new Error(message||'收藏操作失败');
  const token=text(payload.continuationToken).trim(),input=obj(payload.input);if(!token||!Object.keys(input).length)throw new Error('收藏工作流缺少交互参数');
  if(!['select','text','confirm','form'].includes(text(input.type)||'select'))throw new Error(`不支持的收藏工作流交互类型：${text(input.type)}`);
  const answer=await prompt(input);
  response=await plugin.call('continueFavoriteAction',[{comicId,action,continuationToken:token,input:answer??{cancelled:true},extern:{}}]);
 }
 throw new Error('收藏工作流超过最大交互步骤');
}
