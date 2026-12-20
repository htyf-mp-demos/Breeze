const str=(value:unknown)=>value==null?'':String(value).trim();

/** 图源网页入口仅接受 HTTP(S)，与源端 WebViewPage 的初始 URL 规则一致。 */
export function parseDiscoverWeb(payload:Record<string,unknown>):{title:string;url:string}|null {
 const url=str(payload.url);if(!url)return null;
 try {const parsed=new URL(url);if(!['http:','https:'].includes(parsed.protocol)||!parsed.hostname)return null;}
 catch{return null;}
 return {title:str(payload.title)||'网页',url};
}
