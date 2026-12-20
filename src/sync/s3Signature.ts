import {Buffer} from 'buffer';

export interface S3Crypto {sha256(data:Uint8Array):Uint8Array;hmac(key:Uint8Array,data:Uint8Array):Uint8Array}
const bytes=(value:string)=>Buffer.from(value,'utf8');
const hex=(value:Uint8Array)=>Buffer.from(value).toString('hex');
export const s3Encode=(value:string)=>encodeURIComponent(value).replace(/[!'()*]/g,c=>`%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/** AWS Signature V4；调用方须保证 URL 的路径和查询与签名使用的值完全一致。 */
export function signS3Request(input:{method:string;host:string;path:string;query:readonly [string,string][];headers?:Record<string,string>;body:Uint8Array;date:Date;region:string;accessKey:string;secretKey:string;crypto:S3Crypto}):{authorization:string;headers:Record<string,string>;query:string}{
 const date=input.date.toISOString().replace(/[:-]|\.\d{3}/g,''),day=date.slice(0,8);
 const payload=hex(input.crypto.sha256(input.body));
 const headers:Record<string,string>={};for(const [key,value] of Object.entries(input.headers??{}))headers[key.toLowerCase()]=value.trim().replace(/\s+/g,' ');
 headers.host=input.host;headers['x-amz-content-sha256']=payload;headers['x-amz-date']=date;
 const names=Object.keys(headers).sort(),canonicalHeaders=names.map(name=>`${name}:${headers[name]}\n`).join('');
 const query=input.query.map(([key,value])=>[s3Encode(key),s3Encode(value)] as const).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]<b[1]?-1:a[1]>b[1]?1:0).map(([key,value])=>`${key}=${value}`).join('&');
 const canonical=[input.method,input.path,query,canonicalHeaders,names.join(';'),payload].join('\n');
 const scope=`${day}/${input.region}/s3/aws4_request`,stringToSign=`AWS4-HMAC-SHA256\n${date}\n${scope}\n${hex(input.crypto.sha256(bytes(canonical)))}`;
 const hmac=(key:Uint8Array,value:string)=>input.crypto.hmac(key,bytes(value));
 const signing=hmac(hmac(hmac(hmac(bytes(`AWS4${input.secretKey}`),day),input.region),'s3'),'aws4_request');
 const signature=hex(hmac(signing,stringToSign));
 return {authorization:`AWS4-HMAC-SHA256 Credential=${input.accessKey}/${scope}, SignedHeaders=${names.join(';')}, Signature=${signature}`,headers,query};
}
