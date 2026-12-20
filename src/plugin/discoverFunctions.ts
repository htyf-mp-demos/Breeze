const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const text=(value:unknown)=>value==null?'':String(value);

export interface DiscoverFunction {title:string;action:Record<string,unknown>;enabled:boolean}

/** 相同类型的嵌套路由也要区分具体页面，避免父页面的弹窗浮到子页面上。 */
export function isDiscoverDialogVisible(screen:string,routeKey:string|undefined,ownerKey:string,index:number,count:number):boolean {
 return screen==='discover'&&routeKey===ownerKey&&index===count-1;
}

/** 对齐源端功能按钮默认动作，并为图源相关动作绑定实际来源。 */
export function discoverFunctions(info:unknown,source:string):DiscoverFunction[]{
 const root=object(info),data=object(root.data),metadata=Object.keys(data).length?{...root,...data}:root;
 const raw=metadata.functions??metadata.function;
 if(!Array.isArray(raw))return [];
 return raw.map(value=>{
  const item=object(value),id=text(item.id).trim(),title=item.title==null?'未命名':text(item.title).trim();
  let action=object(item.action);
  if(!Object.keys(action).length&&id)action={type:'openPluginFunction',payload:{id,title,presentation:'page'}};
  const type=text(action.type).trim();
  if(['openPluginFunction','openCloudFavorite','openSearch','openComicList','openComicInfo'].includes(type)){
   const payload:Record<string,unknown>={...object(action.payload),source};
   if(type==='openComicList')payload.scene={...object(payload.scene),source};
   action={...action,payload};
  }
  return {title,action,enabled:Object.keys(action).length>0};
 });
}

/** 来源由宿主决定，其余非空参数并入 extern，显式 extern 字段优先。 */
export function discoverSearchPayload(payload:Record<string,unknown>):{keyword:string;extern:Record<string,unknown>}{
 const extern={...object(payload.extern)};
 for(const [key,value] of Object.entries(payload))if(key!=='source'&&key!=='extern'&&value!=null&&!(typeof value==='string'&&!value.trim())&&!(key in extern))extern[key]=value;
 const direct=text(payload.keyword);return {keyword:direct||text(extern.keyword),extern};
}
