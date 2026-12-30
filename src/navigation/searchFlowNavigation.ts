type RouteState={index:number;routes:readonly {name:string;params?:object}[]};
type Navigation={getState:()=>RouteState;push:(name:'SearchFlow',params:{id:number})=>void;goBack:()=>void};

/** 从主入口或详情发起搜索时立即入栈，提交前避免重复创建路由。 */
export class SearchFlowNavigation {
 private openingId:number|null=null;
 private leavingId:number|null=null;
 private removalApproved=false;
 private queuedBack=false;

 open(navigation:Navigation,id:number,prepare:()=>void,origin:'main'|'detail'|'follows'='main'):'opened'|'busy'|'unavailable' {
  if(this.openingId!==null||this.leavingId!==null)return 'busy';
  const state=navigation.getState();
  if(state.routes[state.index]?.name!==(origin==='main'?'Main':origin==='follows'?'Follows':'Detail'))return 'unavailable';
  this.openingId=id;
  try{prepare();navigation.push('SearchFlow',{id});}catch(error){this.openingId=null;throw error;}
  return 'opened';
 }

 /** 等待路由和搜索内容同时提交，避免旧状态误触发返回。 */
 observe(state:RouteState,screen:string):'waiting'|'ready'|'left'|'none' {
  if(this.leavingId!==null){
   const top=state.routes[state.index];
   if(top?.name==='SearchFlow'&&(top.params as {id?:number}|undefined)?.id===this.leavingId)return 'waiting';
   this.leavingId=null;this.removalApproved=false;return 'left';
  }
  if(this.openingId===null)return 'none';
  const top=state.routes[state.index];
  if(top?.name==='SearchFlow'&&(top.params as {id?:number}|undefined)?.id===this.openingId&&screen==='search'){this.openingId=null;return 'ready';}
  return 'waiting';
 }

 isOpening():boolean {return this.openingId!==null;}
 isLeaving():boolean {return this.leavingId!==null;}

 /** 已提交的搜索直接返回；尚未入栈的旧恢复路径由调用方处理。 */
 leave(navigation:Navigation,prepare:()=>void):'left'|'busy'|'unavailable' {
  if(this.openingId!==null||this.leavingId!==null)return 'busy';
  const state=navigation.getState(),top=state.routes[state.index];
  const id=(top?.params as {id?:number}|undefined)?.id;
  if(top?.name!=='SearchFlow'||typeof id!=='number')return 'unavailable';
  this.leavingId=id;this.removalApproved=false;
  try{prepare();navigation.goBack();}catch(error){this.leavingId=null;throw error;}
  return 'left';
 }

 removal(id:number,actionType?:string):'allow'|'block'|'delegate' {
  if(this.leavingId!==id)return 'delegate';
  if(!this.removalApproved&&(!actionType||actionType==='GO_BACK')){this.removalApproved=true;return 'allow';}
  return 'block';
 }

 queueBackIfOpening():boolean {if(this.openingId===null&&this.leavingId===null)return false;this.queuedBack=true;return true;}
 takeQueuedBack():boolean {if(this.openingId!==null||this.leavingId!==null||!this.queuedBack)return false;this.queuedBack=false;return true;}
 cancel():void {this.openingId=null;this.queuedBack=false;}
 reset():void {this.cancel();this.leavingId=null;this.removalApproved=false;}
}
