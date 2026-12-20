type RouteState={index:number;routes:readonly {name:string}[]};
import {StackActions} from '@react-navigation/native';

type DetailNavigationTarget={getState:()=>RouteState;push:(name:'Detail')=>void;goBack:()=>void;dispatch:(action:ReturnType<typeof StackActions.replace>)=>void};

/** 详情搜索保留父详情路由；结果详情及推荐详情应计入新的层数。 */
export function detailDepthForNavigation(recommendations:number,searchParents:number,hasOfflineSearchParent:boolean):number {
 return 1+recommendations+searchParents+(hasOfflineSearchParent?1:0);
}

/** 普通详情与推荐详情直接通过导航动作打开和返回。 */
export class DetailNavigation {
 private openingDepth:number|null=null;
 private leaving:'GO_BACK'|'REPLACE'|null=null;

 open(navigation:DetailNavigationTarget,desiredDepth:number):boolean {
  const state=navigation.getState(),count=state.routes.filter(route=>route.name==='Detail').length,top=state.routes[state.index]?.name;
  if(this.openingDepth!==null||count>=desiredDepth||!['Main','Detail','Follows','Aggregate','AggregateResult','SearchFlow','DetailList','DiscoverList','DiscoverFunction'].includes(top??''))return false;
  this.openingDepth=desiredDepth;
  try{navigation.push('Detail');}catch(error){this.openingDepth=null;throw error;}
  return true;
 }

 /** 入栈动作未提交时，不要由兼容恢复逻辑再次推入同一页面。 */
 waiting(state:RouteState,wantsDetail:boolean):boolean {
  if(this.openingDepth===null)return false;
  if(!wantsDetail||state.routes.filter(route=>route.name==='Detail').length>=this.openingDepth){this.openingDepth=null;return false;}
  return true;
 }

 leave(navigation:DetailNavigationTarget,prepare:()=>void):boolean {
  const state=navigation.getState();
  if(this.leaving||state.routes[state.index]?.name!=='Detail')return false;
  this.leaving='GO_BACK';
  try{prepare();navigation.goBack();}catch(error){this.leaving=null;throw error;}
  return true;
 }

 /** 将当前详情替换成其列表，父详情快照由调用方保存。 */
 replaceWithList(navigation:DetailNavigationTarget,id:number,prepare:()=>void):boolean {
  const state=navigation.getState();
  if(this.leaving||state.routes[state.index]?.name!=='Detail')return false;
  this.leaving='REPLACE';
  try{prepare();navigation.dispatch(StackActions.replace('DetailList',{id}));}catch(error){this.leaving=null;throw error;}
  return true;
 }

 consumeRemoval(actionType?:string):boolean {if(!this.leaving||(actionType&&actionType!==this.leaving))return false;this.leaving=null;this.openingDepth=null;return true;}
 isLeaving():boolean {return this.leaving!==null;}
 reset():void {this.openingDepth=null;this.leaving=null;}
}
