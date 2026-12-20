/** 图源更新时移除不可用项，自动选中新启用项；空结果回退为全部可用图源。 */
export function reconcileShelfSources(selected:ReadonlySet<string>,previous:readonly string[],available:readonly string[]):Set<string> {
 const valid=new Set(available),old=new Set(previous),next=new Set([...selected].filter(id=>valid.has(id)));
 for(const id of available)if(!old.has(id))next.add(id);
 return next.size?next:new Set(available);
}

/** 内置图源默认启用；显式停用覆盖默认值，自定义图源仅包含启用项。 */
export function availableShelfSourceIds(builtins:readonly string[],installed:readonly {id:string;enabled:boolean}[]):string[] {
 const result=new Set(builtins.filter(id=>installed.find(item=>item.id===id)?.enabled!==false));
 for(const item of installed)if(item.enabled)result.add(item.id);
 return [...result].sort();
}

/** 对未改变的图源集合不重置用户有意清空的筛选。 */
export function reconcileShelfSourceChange(selected:readonly string[],previous:readonly string[],available:readonly string[]):string[] {
 const before=[...new Set(previous)].sort(),after=[...new Set(available)].sort();
 if(before.length===after.length&&before.every((id,index)=>id===after[index]))return [...selected];
 return [...reconcileShelfSources(new Set(selected),before,after)].sort();
}

/** 下载来源也包含停用、已卸载但仍有本地漫画的图源。 */
export function downloadShelfSourceOptions(installed:readonly {id:string;name:string;enabled:boolean}[],downloads:readonly {source:string}[]):{id:string;name:string}[] {
 const options=new Map<string,string>();
 for(const item of installed)if(item.enabled)options.set(item.id,item.name);
 for(const record of downloads){const id=record.source.trim();if(id&&!options.has(id))options.set(id,installed.find(item=>item.id===id)?.name||id);}
 return [...options].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([id,name])=>({id,name}));
}
