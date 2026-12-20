import {Buffer} from 'buffer';
import {XMLParser,XMLValidator} from 'fast-xml-parser';

export interface DavResponse {status:number;body:Uint8Array}
export type DavRequest=(input:{url:string;method:'PROPFIND'|'GET'|'MKCOL'|'PUT'|'DELETE';headers:Record<string,string>;body?:string|Uint8Array})=>Promise<DavResponse>;
/** 使用宿主 fetch 读取完整响应；保留 HTTP 状态以供 WebDAV 层处理。 */
export function createFetchDavRequest(fetchImpl:typeof fetch=fetch,timeoutMs=120000):DavRequest {
  return async input=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
    try{const body=input.body instanceof Uint8Array?Uint8Array.from(input.body).buffer:input.body;const response=await fetchImpl(input.url,{method:input.method,headers:input.headers,body,signal:controller.signal});return {status:response.status,body:new Uint8Array(await response.arrayBuffer())};}
    finally{clearTimeout(timer);}
  };
}
const roots=['/Breeze_v1','/Breeze','/Breeze_setting'];
const propfind='<?xml version="1.0" encoding="utf-8"?><D:propfind xmlns:D="DAV:"><D:allprop/></D:propfind>';
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const list=(value:unknown):unknown[]=>Array.isArray(value)?value:value==null?[]:[value];
// 避免服务端或代理再次解码后改变路径层级、查询或片段。
const unsafePath=(value:string)=>/[?#]|%(?:25|2f|5c|3f|23)/i.test(value);

function normalize(path:string):string {
  const trimmed=path.trim();if(!trimmed)throw new Error('WebDAV 路径为空');
  // RN 宿主的 URL 实现可能把无基址的绝对路径解析成根目录；
  // 只有完整 HTTP(S) URL 才需要经过 URL 解析。
  let raw=trimmed;if(/^https?:\/\//i.test(trimmed))raw=new URL(trimmed).pathname;
  let value=raw.replace(/\\/g,'/').replace(/\/{2,}/g,'/');if(!value.startsWith('/'))value='/'+value;
  if(value.length>1)value=value.replace(/\/$/,'');return value;
}
function managedHref(href:string):string {
  if(unsafePath(href))throw new Error('WebDAV 路径不属于同步目录');
  const path=normalize(href);
  for(const root of roots){if(path===root||path.endsWith(root))return root;const index=path.indexOf(`${root}/`);if(index>=0)return path.slice(index);}
  throw new Error('WebDAV 返回了非同步目录的路径');
}
function managedPath(path:string):string {
  if(unsafePath(path))throw new Error('WebDAV 路径不属于同步目录');
  const normalized=normalize(path);
  if(!roots.some(root=>normalized===root||normalized.startsWith(root+'/'))||normalized.split('/').some(part=>part==='..'||part==='.'||/%2e/i.test(part)))throw new Error('WebDAV 路径不属于同步目录');
  return normalized;
}
function parseEntries(bytes:Uint8Array):{path:string;directory:boolean}[] {
  const xml=Buffer.from(bytes).toString('utf8');
  if(XMLValidator.validate(xml)!==true)throw new Error('WebDAV 列表格式无效');
  const parsed=object(new XMLParser({removeNSPrefix:true,ignoreAttributes:false}).parse(xml)),multi=object(parsed.multistatus);
  if(!Object.keys(multi).length)throw new Error('WebDAV 列表缺少 multistatus');
  return list(multi.response).map(value=>{
    const response=object(value),href=response.href;
    if(typeof href!=='string'||!href)throw new Error('WebDAV 列表缺少 href');
    const path=managedPath(managedHref(href));
    const directory=list(response.propstat).some(item=>{const stat=object(item),props=object(stat.prop),type=object(props.resourcetype);return typeof stat.status==='string'&&/^HTTP\/\d+(?:\.\d+)?\s+2\d{2}(?:\s|$)/i.test(stat.status.trim())&&Object.prototype.hasOwnProperty.call(type,'collection');});
    return {path,directory};
  });
}

/** 独立 WebDAV 适配器；尚未连接存储或同步入口。 */
export class WebDavRead {
  private readonly host:string;
  private readonly authorization:string;
  constructor(host:string,username:string,password:string,private readonly request:DavRequest,private readonly delay:()=>Promise<void>=()=>new Promise(resolve=>setTimeout(resolve,2000))){
    const url=new URL(host.trim());if(!['http:','https:'].includes(url.protocol)||!username.trim()||!password||url.username||url.password||url.search||url.hash)throw new Error('WebDAV 配置无效');
    this.host=url.toString().replace(/\/+$/,'');this.authorization=`Basic ${Buffer.from(`${username}:${password}`,'utf8').toString('base64')}`;
  }
  private call(path:string,method:'PROPFIND'|'GET'|'MKCOL'|'PUT'|'DELETE',depth?:number,payload?:{bytes:Uint8Array;contentType:string}):Promise<DavResponse>{
    const headers:Record<string,string>={Authorization:this.authorization};
    if(depth!==undefined){headers.Depth=String(depth);headers['Content-Type']='text/xml; charset="utf-8"';}
    if(payload)headers['Content-Type']=payload.contentType;
    return this.request({url:this.host+path,method,headers,...(depth!==undefined?{body:propfind}:payload?{body:payload.bytes}:{})});
  }
  async testConnection():Promise<void>{
    const response=await this.call('/','PROPFIND',0);if(response.status<200||response.status>=300)throw new Error(`WebDAV 连接失败 (${response.status})`);
    const xml=Buffer.from(response.body).toString('utf8');if(XMLValidator.validate(xml)!==true)throw new Error('WebDAV 连接响应格式无效');
    const parsed=object(new XMLParser({removeNSPrefix:true,ignoreAttributes:false}).parse(xml));if(!Object.prototype.hasOwnProperty.call(parsed,'multistatus'))throw new Error('WebDAV 连接响应缺少 multistatus');
  }
  async ensureRemoteReady():Promise<void>{
    try{const response=await this.call('/Breeze_v1/','PROPFIND',0);if([200,207,301,302,403,405].includes(response.status))return;}catch{/* 源端在目录探测失败时尝试创建。 */}
    const response=await this.call('/Breeze_v1/','MKCOL');if(![201,204,405,301,302].includes(response.status))throw new Error(`WebDAV 创建目录失败 (${response.status})`);
  }
  async uploadFile(path:string,bytes:Uint8Array,contentType='application/octet-stream'):Promise<void>{
    const target=managedPath(path);if(roots.includes(target))throw new Error('不能覆盖同步目录');
    const response=await this.call(target,'PUT',undefined,{bytes,contentType});if(![200,201,204].includes(response.status))throw new Error(`WebDAV 上传失败 (${response.status})`);
  }
  async deleteFiles(paths:readonly string[]):Promise<void>{
    const targets=[...new Set(paths.map(managedPath))].filter(path=>!roots.includes(path)).sort((a,b)=>{const depth=(value:string)=>value.split('/').filter(Boolean).length;const diff=depth(b)-depth(a);return diff|| (a===b?0:a>b?-1:1);});
    for(const path of targets){const response=await this.call(path,'DELETE');if(![200,202,204,404].includes(response.status))throw new Error(`WebDAV 删除失败 (${response.status})`);}
  }
  async listFiles():Promise<string[]> {
    const pending=[...roots],visited=new Set<string>(),found=new Set<string>();
    while(pending.length){const dir=managedPath(pending.shift()!);if(visited.has(dir))continue;visited.add(dir);
      const response=await this.call(dir+'/', 'PROPFIND',1);if(response.status===404||response.status===409)continue;
      if(response.status<200||response.status>=300)throw new Error(`WebDAV 列表请求失败 (${response.status})`);
      for(const entry of parseEntries(response.body)){if(roots.includes(entry.path))continue;found.add(entry.path);if(entry.directory&&!visited.has(entry.path))pending.push(entry.path);}
    }
    return [...found].sort();
  }
  async readMd5():Promise<string>{const response=await this.call('/Breeze_v1/comic.md5','GET');if(response.status===404)return '';if(response.status<200||response.status>=300)throw new Error(`WebDAV 校验文件请求失败 (${response.status})`);return Buffer.from(response.body).toString('utf8').trim();}
  async readFile(path:string):Promise<Uint8Array>{
    const target=managedPath(path);
    for(let attempt=0;attempt<3;attempt++){
      const response=await this.call(target,'GET'),status=response.status;
      if(status===200||status===206)return response.body;
      if(status===409||status===423||status===429||status>=500){await this.delay();continue;}
      throw new Error(`WebDAV 文件请求失败 (${status})`);
    }
    throw new Error('WebDAV 文件请求重试次数已耗尽');
  }
}
