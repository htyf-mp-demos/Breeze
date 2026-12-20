const map=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const str=(v:unknown)=>v==null?'':String(v).trim();
export interface WebLoginConfig {openUrl:string;watchUrl:string;title:string;setCookieFnPath:string;intervalMs:number;ignoreNames:string[]}
export interface LoginCookie {name:string;value:string;domain?:string}
function validHttp(raw:string):boolean {try{const u=new URL(raw);return (u.protocol==='http:'||u.protocol==='https:')&&!!u.hostname;}catch{return false;}}
/** 解读源设置动作中的网页登录协议；不记录或输出 Cookie。 */
export function parseWebLogin(result:unknown):WebLoginConfig|null {
 const root=map(result),merged={...root,...map(root.data)},payload=map(map(merged.action).payload);
 const openUrl=str(merged.openUrl??payload.url),setCookieFnPath=str(merged.setCookieFnPath);if(!validHttp(openUrl)||!setCookieFnPath)return null;
 const watchUrl=str(merged.redirectWatchUrl);const n=Number(merged.cookiePollIntervalMs);
 return {openUrl,watchUrl:validHttp(watchUrl)?watchUrl:'',title:str(merged.openTitle??payload.title)||'网页登录',setCookieFnPath,intervalMs:Number.isFinite(n)&&n>0?Math.max(100,Math.trunc(n)):500,ignoreNames:['cf_clearance',...(Array.isArray(merged.ignoreCookieNames)?merged.ignoreCookieNames.map(v=>str(v).toLowerCase()).filter(Boolean):[])]};
}
export function matchesLoginHost(host:string,domain:string):boolean {const h=host.trim().toLowerCase(),d=domain.trim().toLowerCase().replace(/^\.+/,'');return !!h&&!!d&&(h===d||h.endsWith(`.${d}`));}
export function matchesLoginRedirect(current:string,watch:string):boolean {
 if(!current||!watch)return false;if(current===watch)return true;
 try{const a=new URL(current),b=new URL(watch);if(!matchesLoginHost(a.hostname,b.hostname)||a.pathname!==b.pathname)return false;if(watch.includes('?')&&!b.search)return !a.search;return !b.search||a.search===b.search;}catch{return false;}
}
export function loginCookieHeader(cookies:readonly LoginCookie[],targetUrl:string,ignored:readonly string[]):string {
 let target:string;try{target=new URL(targetUrl).hostname;}catch{return '';}
 const excluded=new Set(ignored.map(v=>v.toLowerCase())),selected=new Map<string,string>();
 for(const cookie of cookies){const name=cookie.name.trim();if(!name||excluded.has(name.toLowerCase()))continue;const domain=cookie.domain?.trim()??'';if(domain&&!matchesLoginHost(target,domain))continue;selected.set(name,cookie.value);}
 return [...selected].map(([name,value])=>`${name}=${value}`).join('; ');
}
