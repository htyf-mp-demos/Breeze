import {Buffer} from 'buffer';
export const formDataHeader='x-rquickjs-host-body-formdata-v1';
const quoted=(s:string)=>s.replace(/\r/g,'%0D').replace(/\n/g,'%0A').replace(/"/g,'%22');
const object=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
/** 将 QuickJS 的表单计划转为二进制 multipart 请求体。 */
export function encodeHostFormData(input:Uint8Array,boundary=`breeze-${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`):{body:Uint8Array;contentType:string}{
 if(!/^[a-zA-Z0-9-]{1,70}$/.test(boundary))throw new Error('multipart boundary 无效');
 const plan=object(JSON.parse(Buffer.from(input).toString('utf8')));
 if(plan.kind!==undefined&&plan.kind!=='rquickjs-formdata-v1')throw new Error('不支持的表单格式');
 if(!Array.isArray(plan.entries))throw new Error('表单字段无效');
 const chunks:Uint8Array[]=[];const write=(s:string)=>chunks.push(Buffer.from(s,'utf8'));
 for(const entry of plan.entries){
  const part=object(entry);if(typeof part.name!=='string'||typeof part.kind!=='string')throw new Error('表单字段无效');
  const name=quoted(part.name),kind=part.kind.toLowerCase();write(`--${boundary}\r\n`);
  if(kind==='text'){
   if(typeof part.value!=='string')throw new Error('表单文本字段缺少值');
   write(`Content-Disposition: form-data; name="${name}"\r\n\r\n`);write(part.value);write('\r\n');
  }else if(kind==='binary'){
   if(typeof part.dataB64!=='string')throw new Error('表单文件字段缺少数据');
   const b64=part.dataB64.trim();if(!/^(?:[A-Za-z0-9+/_-]{4})*(?:[A-Za-z0-9+/_-]{2}(?:==)?|[A-Za-z0-9+/_-]{3}=?|)$/.test(b64))throw new Error('表单文件 Base64 无效');
   const filename=typeof part.filename==='string'?`; filename="${quoted(part.filename)}"`:'';
   const mime=typeof part.contentType==='string'?part.contentType.trim():'';
   if(mime&&(!/^[\x20-\x7e]+$/.test(mime)||!mime.includes('/')))throw new Error('表单文件类型无效');
   write(`Content-Disposition: form-data; name="${name}"${filename}\r\n`);if(mime)write(`Content-Type: ${mime}\r\n`);write('\r\n');chunks.push(Buffer.from(b64.replace(/-/g,'+').replace(/_/g,'/'),'base64'));write('\r\n');
  }else throw new Error('不支持的表单字段类型');
 }
 write(`--${boundary}--\r\n`);return {body:Buffer.concat(chunks),contentType:`multipart/form-data; boundary=${boundary}`};
}

/** 图源 HTTP 请求；二进制请求体以字节数组传递，null 表示没有请求体。 */
export interface PluginHttpRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: number[] | null;
}

/** 响应体保持原始字节；调用方负责放入 QuickJS 对应的缓冲池。 */
export interface PluginHttpResponse {
  status: number;
  statusText: string;
  url: string;
  headers: Record<string, string>;
  body: number[];
}

/**
 * 调用宿主 fetch 发起单次请求。HTTP 4xx/5xx 仍返回响应，网络错误和取消向调用者抛出。
 * 代理、证书策略、域名前置和 multipart 源端行为尚需宿主专项适配。
 */
export async function sendPluginHttpRequest(
  request: PluginHttpRequest,
  signal: AbortSignal,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 30000,
): Promise<PluginHttpResponse> {
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new TypeError('仅支持 HTTP 和 HTTPS');
  if (!request.method.trim()) throw new TypeError('HTTP method 不能为空');
  let body: ArrayBuffer | undefined;
  const headers:Record<string,string>={};let multipart=false;
  for(const [key,value] of Object.entries(request.headers)){if(key.toLowerCase()===formDataHeader)multipart=['1','true','yes','on'].includes(String(value).trim().toLowerCase());else headers[key]=value;}
  if(multipart&&request.body===null)throw new Error('表单请求缺少数据');
  if (request.body !== null) {
    if (!Array.isArray(request.body) || request.body.some(byte => !Number.isInteger(byte) || byte < 0 || byte > 255)) {
      throw new TypeError('请求体必须是字节数组');
    }
    let bytes:Uint8Array=new Uint8Array(request.body);
    if(multipart){const encoded=encodeHostFormData(bytes);bytes=encoded.body;for(const key of Object.keys(headers))if(key.toLowerCase()==='content-type')delete headers[key];headers['content-type']=encoded.contentType;}
    body = Uint8Array.from(bytes).buffer;
  }
  if(signal.aborted){const error=new Error('请求已取消');error.name='AbortError';throw error;}
  const controller=new AbortController();let timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeoutMs);
  const cancel=()=>{clearTimeout(timer);controller.abort();};
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted)cancel();
  try{
    const response=await fetchImpl(url.toString(),{method:request.method,headers,body,signal:controller.signal});
    const responseHeaders:Record<string,string>=Object.create(null);
    response.headers.forEach((value,key)=>{responseHeaders[key]=value;});
    return {status:response.status,statusText:response.statusText,url:response.url||url.toString(),headers:responseHeaders,body:Array.from(new Uint8Array(await response.arrayBuffer()))};
  }catch(error){
    if(timedOut){const timeout=new Error('请求超时');timeout.name='TimeoutError';throw timeout;}
    throw error;
  }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel);}

}
