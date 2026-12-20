/** 同步详情状态与导航栈；阅读器和预览在详情上方时不移除详情。 */
export function detailRouteAction(screen:string,routes:readonly string[],top:string|undefined,desiredDepth=1):'push'|'pop'|'none' {
 const detail=screen==='detail'||screen==='offlineDetail',count=routes.filter(name=>name==='Detail').length;
 const target=detail?Math.max(1,Math.trunc(desiredDepth)):0;
 if(detail&&count<target&&(top==='Main'||top==='Detail'||top==='Follows'||top==='Aggregate'||top==='AggregateResult'||top==='SearchFlow'||top==='DetailList'))return 'push';
 if(top==='Detail'&&screen!=='reader'&&count>target)return 'pop';
 return 'none';
}
