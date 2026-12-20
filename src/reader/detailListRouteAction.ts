/**
 * 把详情列表的业务快照与导航路由按共同前缀对齐。
 * 详情、阅读或弹窗尚在栈顶时等待其先退出，避免覆盖其他页面。
 */
export function detailListRouteAction(screen:string,desired:readonly number[],actual:readonly number[],top:string|undefined):{kind:'push';id:number}|{kind:'pop'}|{kind:'none'} {
 let common=0;
 while(common<desired.length&&common<actual.length&&desired[common]===actual[common])common++;
 if(top==='DetailList'&&actual.length>common)return {kind:'pop'};
 if(screen==='detailList'&&actual.length===common&&desired.length>common&&['Main','Follows','Aggregate','AggregateResult','SearchFlow','DetailList'].includes(top??''))return {kind:'push',id:desired[common]};
 return {kind:'none'};
}
