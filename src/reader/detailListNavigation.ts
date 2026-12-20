import {StackActions} from '@react-navigation/native';
import type {DetailNavigation} from './detailNavigation';

type RouteState={index:number;routes:readonly {name:string;params?:object}[]};
type Navigation={getState:()=>RouteState;push:(name:'Detail')=>void;goBack:()=>void;dispatch:(action:ReturnType<typeof StackActions.replace>)=>void};
type Pending={kind:'list';id:number}|{kind:'detail';id:number};

/** 详情与列表之间直接切换路由，业务快照只负责恢复内容。 */
export class DetailListNavigation {
 private pending:Pending|null=null;
 private removingId:number|null=null;
 private queuedBack=false;

 open(navigation:Navigation,detail:DetailNavigation,id:number,prepare:()=>void):'opened'|'busy'|'unavailable' {
  if(this.pending||detail.isLeaving())return 'busy';
  this.pending={kind:'list',id};
  try{if(detail.replaceWithList(navigation,id,prepare))return 'opened';}catch(error){this.pending=null;throw error;}
  this.pending=null;
  return 'unavailable';
 }

 close(navigation:Navigation,id:number,prepare:()=>void):boolean {
  const state=navigation.getState(),top=state.routes[state.index];
  if(this.pending||top?.name!=='DetailList'||(top.params as {id?:number}|undefined)?.id!==id)return false;
  this.pending={kind:'detail',id};this.removingId=id;
  try{prepare();navigation.dispatch(StackActions.replace('Detail'));}catch(error){this.pending=null;this.removingId=null;throw error;}
  return true;
 }

 consumeRemoval(id:number,actionType?:string):boolean {if(this.removingId!==id||(actionType&&actionType!=='REPLACE'))return false;this.removingId=null;return true;}
 isRemoving(id:number):boolean {return this.removingId===id;}

 /** 切换提交前收到返回时，等目标页面就绪后处理一次。 */
 queueBackIfWaiting():boolean {if(!this.pending)return false;this.queuedBack=true;return true;}
 takeQueuedBack():boolean {if(this.pending||!this.queuedBack)return false;this.queuedBack=false;return true;}

 /** 图源改变后旧快照不再有效；已发出的替换仍须通过 beforeRemove。 */
 cancelWaiting():void {this.pending=null;this.queuedBack=false;}

 /** 等待路由和业务快照都提交，再允许兼容恢复逻辑介入。 */
 waiting(state:RouteState,screen:string,desired:readonly number[]):boolean {
  if(!this.pending)return false;
  const top=state.routes[state.index],pending=this.pending;
  const ready=pending.kind==='list'
   ?top?.name==='DetailList'&&(top.params as {id?:number}|undefined)?.id===pending.id&&screen==='detailList'&&desired.at(-1)===pending.id
   :top?.name==='Detail'&&['detail','offlineDetail','downloads'].includes(screen)&&!desired.includes(pending.id);
  if(ready){this.pending=null;return false;}
  return true;
 }

 reset():void {this.pending=null;this.removingId=null;this.queuedBack=false;}
}
