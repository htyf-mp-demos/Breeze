type MapValue=Record<string,unknown>;
const object=(value:unknown):MapValue=>value&&typeof value==='object'&&!Array.isArray(value)?value as MapValue:{};
const text=(value:unknown)=>typeof value==='string'?value:'';
const actionText=(value:unknown)=>value==null?'':String(value);
/** 源详情动作会先将类型转成字符串并去除首尾空格。 */
export const detailActionType=(action:MapValue)=>actionText(action.type).trim();
export interface DetailLabel {name:string;copyText:string;action:MapValue}
export interface DetailMetadataGroup {name:string;values:DetailLabel[]}
/** 源标签去除空格与回车；长按优先复制图源指定文本。 */
export function detailLabel(value:unknown,compact:boolean):DetailLabel|null {
  const item=object(value),raw=text(item.name);if(!raw.trim())return null;
  const name=compact?raw.replace(/[ \r]/g,''):raw;
  return {name,copyText:text(item.onLongPress).trim()||name,action:object(item.onTap)};
}
export function detailMetadata(info:MapValue){
  const labels=(value:unknown,compact:boolean)=>Array.isArray(value)?value.map(item=>detailLabel(item,compact)).filter((item):item is DetailLabel=>item!==null):[];
  const metadata:DetailMetadataGroup[]=[];
  if(Array.isArray(info.metadata))for(const value of info.metadata){const item=object(value),name=text(item.name).replace(/[ \r]/g,''),values=labels(item.value,true);if(name||values.length)metadata.push({name,values});}
  const creator=object(info.creator);
  return {titleMeta:labels(info.titleMeta,false),metadata,creator:{name:text(creator.name),avatar:object(creator.avatar),action:object(creator.onTap)}};
}
/** 只规范化详情协议实际携带的字段，避免将控制字段混入搜索 extern。 */
export function detailSearchAction(action:MapValue,fallbackSource:string){
  if(detailActionType(action)!=='openSearch')return null;
  const payload=object(action.payload),source=actionText(payload.source).trim()||fallbackSource.trim();
  return {source,keyword:actionText(payload.keyword),extern:object(payload.extern)};
}

/** 详情列表动作优先使用 scene 内指定的图源。 */
export function detailListAction(action:MapValue,fallbackSource:string){
  if(detailActionType(action)!=='openComicList')return null;
  const payload=object(action.payload),scene=object(payload.scene),source=actionText(scene.source).trim()||fallbackSource.trim();
  return {source,scene:{...scene,source},title:actionText(scene.title)};
}
