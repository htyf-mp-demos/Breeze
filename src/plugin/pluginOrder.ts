/** 移动一个图源，其他图源相对顺序保持不变。 */
export function movePluginOrder(ids:readonly string[],id:string,target:number):string[]{
 const from=ids.indexOf(id);if(from<0||!Number.isFinite(target))return [...ids];
 const next=[...ids],to=Math.max(0,Math.min(next.length-1,Math.round(target)));
 if(from!==to){next.splice(from,1);next.splice(to,0,id);}return next;
}
