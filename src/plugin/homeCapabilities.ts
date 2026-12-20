/** 插件首页候选与 Flutter 注册表一致，只接受 getInfo 中明确为 true 的 haveHome。 */
export function hasHomeCapability(value:unknown):boolean {
 const root=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
 const data=root.data&&typeof root.data==='object'&&!Array.isArray(root.data)?root.data as Record<string,unknown>:{};
 return (root.haveHome??data.haveHome)===true;
}
