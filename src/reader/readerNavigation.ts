type RouteState={index:number;routes:readonly {name:string}[]};
type ReaderNavigationTarget={getState:()=>RouteState;push:(name:'Reader')=>void;goBack:()=>void};
type RemoveEvent={preventDefault:()=>void;data?:{action?:{type:string}}};

/** 阅读器由导航动作入栈；切换章节时复用同一路由。 */
export class ReaderNavigation {
 private opening=false;
 private leaving=false;
 private removalApproved=false;
 private queuedBack=false;

 open(navigation:ReaderNavigationTarget):boolean {
  if(this.opening||this.leaving||navigation.getState().routes.some(route=>route.name==='Reader'))return false;
  this.opening=true;
  try{navigation.push('Reader');}catch(error){this.opening=false;throw error;}
  return true;
 }

 observe(state:RouteState,screen:string):'waiting'|'ready'|'left'|'none' {
  const present=state.routes.some(route=>route.name==='Reader');
  if(this.opening){if(!present||screen!=='reader')return 'waiting';this.opening=false;return 'ready';}
  if(this.leaving){if(present)return 'waiting';this.leaving=false;this.removalApproved=false;return 'left';}
  return 'none';
 }

 isOpening():boolean {return this.opening;}
 queueBackIfTransitioning():boolean {if(!this.opening&&!this.leaving)return false;this.queuedBack=true;return true;}
 takeQueuedBack():boolean {if(this.opening||this.leaving||!this.queuedBack)return false;this.queuedBack=false;return true;}
 reset():void {this.opening=false;this.leaving=false;this.removalApproved=false;this.queuedBack=false;}

 /** 只有阅读器位于栈顶时才能退出，避免错误关闭其上方的预览页。 */
 leave(navigation:ReaderNavigationTarget,prepare:()=>void):boolean {
  const state=navigation.getState();
  if(this.leaving||state.routes[state.index]?.name!=='Reader')return false;
  this.opening=false;this.leaving=true;this.removalApproved=false;
  try{prepare();navigation.goBack();}catch(error){this.leaving=false;throw error;}
  return true;
 }

 beforeRemove(event:RemoveEvent,active:boolean,onBack:()=>void):void {
  if(this.leaving){if(!this.removalApproved&&(!event.data?.action?.type||event.data.action.type==='GO_BACK')){this.removalApproved=true;return;}event.preventDefault();return;}
  if(this.opening){event.preventDefault();this.queuedBack=true;return;}
  if(active){event.preventDefault();onBack();}
 }
}
