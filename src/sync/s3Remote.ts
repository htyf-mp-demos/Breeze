import {Buffer} from 'buffer';
import {XMLParser,XMLValidator} from 'fast-xml-parser';
import {s3Encode,signS3Request,type S3Crypto} from './s3Signature';

export type S3Request=(input:{url:string;method:'GET'|'PUT'|'DELETE'|'HEAD';headers:Record<string,string>;body?:Uint8Array})=>Promise<{status:number;body:Uint8Array}>;
export function createFetchS3Request(fetchImpl:typeof fetch=fetch,timeoutMs=120000):S3Request {
 return async input=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);try{const response=await fetchImpl(input.url,{method:input.method,headers:input.headers,body:input.body?Uint8Array.from(input.body).buffer:undefined,signal:controller.signal,redirect:'error'});return {status:response.status,body:new Uint8Array(await response.arrayBuffer())};}finally{clearTimeout(timer);}};
}
export interface S3Settings {endpoint:string;port?:number;useSSL:boolean;pathStyle:boolean;bucket:string;accessKey:string;secretKey:string;region?:string}
const prefixes=['Breeze_v1/','Breeze/','Breeze_setting/'];
const asObject=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const asList=(value:unknown):unknown[]=>value==null?[]:Array.isArray(value)?value:[value];
function managed(path:string):string {
 const key=path.replace(/^\/+/, '');
 if(!prefixes.some(prefix=>key.startsWith(prefix))||key.split('/').some(part=>part==='.'||part==='..')||key.includes('\\')||/[\u0000-\u001f]/.test(key))throw new Error('S3 路径不属于同步目录');
 return key;
}

/** 与阅读同步协调器兼容的 S3 适配器；尚未接入生产设置与真实服务。 */
export class S3Remote {
 private readonly origin:string;private readonly bucketPath:string;private region:string|undefined;private regionLookup:Promise<string>|undefined;
 constructor(private readonly config:S3Settings,private readonly crypto:S3Crypto,private readonly request:S3Request,private readonly now:()=>Date=()=>new Date()){
  const raw=config.endpoint.trim(),url=new URL(/^https?:\/\//i.test(raw)?raw:`https://${raw}`);
  if(!raw||!url.hostname||url.username||url.password||!config.bucket.trim()||!config.accessKey.trim()||!config.secretKey||url.search||url.hash)throw new Error('S3 配置无效');
  if(!/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(config.bucket)||config.bucket.includes('..'))throw new Error('S3 Bucket 名称无效');
  if(config.port!==undefined&&(!Number.isInteger(config.port)||config.port<0||config.port>65535))throw new Error('S3 端口无效');
  const port=config.port&&config.port>0?String(config.port):url.port;
  const host=config.pathStyle?url.hostname:`${config.bucket}.${url.hostname}`;
  const authority=`${host}${port?`:${port}`:''}`;
  this.origin=`${config.useSSL?'https':'http'}://${authority}`;
  this.bucketPath=config.pathStyle?`/${s3Encode(config.bucket)}`:'';
  this.region=config.region?.trim()||undefined;
 }
 private async requestInRegion(region:string,method:'GET'|'PUT'|'DELETE'|'HEAD',key='',query:readonly [string,string][]=[],body?:Uint8Array,contentType?:string){
  const path=`${this.bucketPath}/${key.split('/').map(s3Encode).join('/')}`;
  const host=new URL(this.origin).host,extra:Record<string,string>={};if(contentType)extra['content-type']=contentType;
  const signed=signS3Request({method,host,path,query,headers:extra,body:body??new Uint8Array(),date:this.now(),region,accessKey:this.config.accessKey,secretKey:this.config.secretKey,crypto:this.crypto});
  const headers:Record<string,string>={...signed.headers,Authorization:signed.authorization};delete headers.host;
  return this.request({url:`${this.origin}${path}${signed.query?`?${signed.query}`:''}`,method,headers,...(body?{body}:{})});
 }
 private async discoverRegion():Promise<string>{
  const response=await this.requestInRegion('us-east-1','GET','',[['location','']]);
  if(response.status<200||response.status>=300)throw new Error(`S3 区域查询失败 (${response.status})`);
  const xml=Buffer.from(response.body).toString('utf8');
  if(XMLValidator.validate(xml)!==true)throw new Error('S3 区域响应格式无效');
  const data=asObject(new XMLParser({removeNSPrefix:true,parseTagValue:false,ignoreAttributes:true}).parse(xml));
  if(!Object.prototype.hasOwnProperty.call(data,'LocationConstraint')||typeof data.LocationConstraint!=='string')throw new Error('S3 区域响应缺少 LocationConstraint');
  const value=data.LocationConstraint.trim();
  const region=value===''?'us-east-1':value==='EU'?'eu-west-1':value;
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(region))throw new Error('S3 区域无效');
  return region;
 }
 private async resolveRegion():Promise<string>{
  if(this.region)return this.region;
  if(!this.regionLookup)this.regionLookup=this.discoverRegion();
  const lookup=this.regionLookup;
  try{const region=await lookup;this.region=region;return region;}finally{if(this.regionLookup===lookup)this.regionLookup=undefined;}
 }
 private async call(method:'GET'|'PUT'|'DELETE'|'HEAD',key='',query:readonly [string,string][]=[],body?:Uint8Array,contentType?:string){
  return this.requestInRegion(await this.resolveRegion(),method,key,query,body,contentType);
 }
 async testConnection():Promise<void>{const response=await this.call('HEAD');if(response.status<200||response.status>=300)throw new Error(`S3 Bucket 不存在或没有访问权限 (${response.status})`);}
 async ensureRemoteReady():Promise<void>{}
 async listFiles():Promise<string[]>{
  const result=new Set<string>();
  for(const prefix of prefixes){let token='';const seen=new Set<string>();
   do{const query:[string,string][]=[['list-type','2'],['prefix',prefix],['encoding-type','url']];if(token)query.push(['continuation-token',token]);
    const response=await this.call('GET','',query);if(response.status<200||response.status>=300)throw new Error(`S3 列表请求失败 (${response.status})`);
    const xml=Buffer.from(response.body).toString('utf8');if(XMLValidator.validate(xml)!==true)throw new Error('S3 列表格式无效');
    const data=asObject(asObject(new XMLParser({removeNSPrefix:true,parseTagValue:false}).parse(xml)).ListBucketResult);
    if(!Object.keys(data).length)throw new Error('S3 列表缺少 ListBucketResult');
    for(const item of asList(data.Contents)){const raw=asObject(item).Key;if(typeof raw!=='string')throw new Error('S3 列表缺少对象键');let key:string;try{key=decodeURIComponent(raw);}catch{throw new Error('S3 对象键编码无效');}if(!key.startsWith(prefix))throw new Error('S3 返回非同步目录对象');result.add(managed(key));}
    const truncated=data.IsTruncated;if(truncated!=='true'&&truncated!=='false')throw new Error('S3 分页状态无效');
    if(truncated==='false'){token='';continue;}
    const next=data.NextContinuationToken;if(typeof next!=='string'||!next||seen.has(next))throw new Error('S3 分页令牌无效');seen.add(next);token=next;
   }while(token);
  }
  return [...result].sort();
 }
 async readMd5():Promise<string>{const response=await this.call('GET','Breeze_v1/comic.md5');if(response.status===404)return '';if(response.status<200||response.status>=300)throw new Error(`S3 校验文件请求失败 (${response.status})`);return Buffer.from(response.body).toString('utf8').trim();}
 async readFile(path:string):Promise<Uint8Array>{const response=await this.call('GET',managed(path));if(response.status<200||response.status>=300)throw new Error(`S3 文件请求失败 (${response.status})`);return response.body;}
 async uploadFile(path:string,body:Uint8Array,contentType='application/octet-stream'):Promise<void>{const response=await this.call('PUT',managed(path),[],body,contentType);if(response.status<200||response.status>=300)throw new Error(`S3 上传失败 (${response.status})`);}
 async deleteFiles(paths:readonly string[]):Promise<void>{for(const path of new Set(paths.map(managed))){const response=await this.call('DELETE',path);if(response.status!==404&&(response.status<200||response.status>=300))throw new Error(`S3 删除失败 (${response.status})`);}}
}
