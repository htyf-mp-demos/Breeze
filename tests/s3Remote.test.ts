import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv,createDecipheriv,createHash,createHmac} from 'node:crypto';
import {brotliDecompressSync} from 'node:zlib';
import {signS3Request,type S3Crypto} from '../src/sync/s3Signature';
import {S3Remote,type S3Request} from '../src/sync/s3Remote';
import {ReaderSyncRunner} from '../src/sync/runReaderSync';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';

const crypto:S3Crypto={sha256:data=>createHash('sha256').update(data).digest(),hmac:(key,data)=>createHmac('sha256',key).update(data).digest()};
const config={endpoint:'http://localhost:9000',useSSL:false,pathStyle:true,bucket:'comic-bucket',accessKey:'access',secretKey:'secret',region:'us-east-1'};
const now=()=>new Date('2013-05-24T00:00:00Z');

test('AWS 官方 GET Object 样例签名一致',()=>{
 const signed=signS3Request({method:'GET',host:'examplebucket.s3.amazonaws.com',path:'/test.txt',query:[],headers:{range:'bytes=0-9'},body:new Uint8Array(),date:now(),region:'us-east-1',accessKey:'AKIAIOSFODNN7EXAMPLE',secretKey:'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',crypto});
 assert.match(signed.authorization,/Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
});

test('未指定区域时查询并缓存 Bucket 区域，并发请求共用查询',async()=>{
 const calls:Parameters<S3Request>[0][]=[];
 const request:S3Request=async input=>{calls.push(input);const url=new URL(input.url);
  if(url.searchParams.has('location')){assert.equal(input.method,'GET');assert.match(input.headers.Authorization,/\/us-east-1\/s3\/aws4_request/);await new Promise(resolve=>setTimeout(resolve,10));return {status:200,body:Buffer.from('<LocationConstraint xmlns="http://s3.amazonaws.com/doc/2006-03-01/">ap-northeast-1</LocationConstraint>')};}
  assert.match(input.headers.Authorization,/\/ap-northeast-1\/s3\/aws4_request/);return {status:input.method==='GET'?404:200,body:new Uint8Array()};
 };
 const s3=new S3Remote({...config,region:''},crypto,request,now);
 await Promise.all([s3.testConnection(),s3.readMd5()]);await s3.testConnection();
 assert.equal(calls.filter(call=>new URL(call.url).searchParams.has('location')).length,1);
});

test('区域查询支持空区域与旧 EU 值，显式区域不发查询',async()=>{
 for(const [value,expected] of [['','us-east-1'],['EU','eu-west-1']] as const){
  const calls:Parameters<S3Request>[0][]=[];
  const request:S3Request=async input=>{calls.push(input);return {status:200,body:Buffer.from(new URL(input.url).searchParams.has('location')?`<LocationConstraint>${value}</LocationConstraint>`:'')};};
  await new S3Remote({...config,region:undefined},crypto,request,now).testConnection();
  assert.equal(calls.length,2);assert.match(calls[1].headers.Authorization,new RegExp(`/${expected}/s3/aws4_request`));
 }
 const request:S3Request=async input=>{assert.equal(new URL(input.url).searchParams.has('location'),false);assert.match(input.headers.Authorization,/\/eu-central-1\/s3\/aws4_request/);return {status:200,body:new Uint8Array()};};
 await new S3Remote({...config,region:'eu-central-1'},crypto,request,now).testConnection();
});

test('区域查询失败不执行上传，后续重试可恢复',async()=>{
 let attempt=0,writes=0;
 const request:S3Request=async input=>{
  if(new URL(input.url).searchParams.has('location')){attempt++;return attempt===1?{status:403,body:new Uint8Array()}:{status:200,body:Buffer.from('<LocationConstraint>us-west-2</LocationConstraint>')};}
  writes++;assert.match(input.headers.Authorization,/\/us-west-2\/s3\/aws4_request/);return {status:200,body:new Uint8Array()};
 };
 const s3=new S3Remote({...config,region:undefined},crypto,request,now);
 await assert.rejects(()=>s3.uploadFile('Breeze_v1/comic.bin',Buffer.from('data')),/区域查询失败/);assert.equal(writes,0);
 await s3.uploadFile('Breeze_v1/comic.bin',Buffer.from('data'));assert.equal(writes,1);assert.equal(attempt,2);
});

test('区域响应格式无效时拒绝继续',async()=>{
 for(const xml of ['not xml','<Error>AccessDenied</Error>','<LocationConstraint><Other/></LocationConstraint>','<LocationConstraint>../bad</LocationConstraint>']){
  const request:S3Request=async()=>({status:200,body:Buffer.from(xml)});
  await assert.rejects(()=>new S3Remote({...config,region:undefined},crypto,request,now).testConnection(),/S3 区域/);
 }
});

test('按三个源目录分页列举，签名查询转义并还原对象键',async()=>{
 const requests:string[]=[];
 const request:S3Request=async input=>{requests.push(input.url);assert.match(input.headers.Authorization,/AWS4-HMAC-SHA256/);const url=new URL(input.url);assert.equal(url.pathname,'/comic-bucket/');
  const prefix=url.searchParams.get('prefix'),token=url.searchParams.get('continuation-token');
  let xml='<ListBucketResult><IsTruncated>false</IsTruncated></ListBucketResult>';
  if(prefix==='Breeze_v1/'&&!token)xml='<ListBucketResult><IsTruncated>true</IsTruncated><NextContinuationToken>a&amp;b/c</NextContinuationToken><Contents><Key>Breeze_v1%2Fcomic_1.bin</Key></Contents></ListBucketResult>';
  if(prefix==='Breeze_v1/'&&token==='a&b/c')xml='<ListBucketResult><IsTruncated>false</IsTruncated><Contents><Key>Breeze_v1%2F%E6%BC%AB%E7%94%BB.bin</Key></Contents></ListBucketResult>';
  return {status:200,body:Buffer.from(xml)};
 };
 const s3=new S3Remote(config,crypto,request,now);assert.deepEqual(await s3.listFiles(),['Breeze_v1/comic_1.bin','Breeze_v1/漫画.bin']);
 assert.equal(requests.length,4);assert.ok(requests[1].includes('continuation-token=a%26b%2Fc'));
});

test('读写只允许同步目录，保留二进制并忽略不存在的校验文件',async()=>{
 const calls:Parameters<S3Request>[0][]=[],request:S3Request=async input=>{calls.push(input);if(input.url.endsWith('comic.md5'))return {status:404,body:new Uint8Array()};return {status:input.method==='GET'?200:204,body:Buffer.from([0,255])};};
 const s3=new S3Remote(config,crypto,request,now);assert.equal(await s3.readMd5(),'');
 await s3.uploadFile('/Breeze_v1/漫画.bin',Buffer.from([0,255]));assert.ok(calls.at(-1)!.url.endsWith('/Breeze_v1/%E6%BC%AB%E7%94%BB.bin'));assert.deepEqual([...calls.at(-1)!.body!],[0,255]);
 assert.deepEqual([...await s3.readFile('/Breeze_v1/漫画.bin')],[0,255]);
 await assert.rejects(()=>s3.deleteFiles(['/Breeze_v1/../other']),/同步目录/);
});

test('重复分页令牌和越界对象导致列表失败',async()=>{
 const repeated:S3Request=async()=>({status:200,body:Buffer.from('<ListBucketResult><IsTruncated>true</IsTruncated><NextContinuationToken>same</NextContinuationToken></ListBucketResult>')});
 await assert.rejects(()=>new S3Remote(config,crypto,repeated,now).listFiles(),/分页令牌/);
 const outside:S3Request=async()=>({status:200,body:Buffer.from('<ListBucketResult><IsTruncated>false</IsTruncated><Contents><Key>other%2Ffile</Key></Contents></ListBucketResult>')});
 await assert.rejects(()=>new S3Remote(config,crypto,outside,now).listFiles(),/非同步目录/);
});

test('S3 适配器与同步协调器完成上传和校验文件回读',async()=>{
 const files=new Map<string,Uint8Array>(),request:S3Request=async input=>{
  const url=new URL(input.url),name=decodeURIComponent(url.pathname.slice('/comic-bucket/'.length));
  assert.match(input.headers.Authorization,/Credential=access\/20130524\/us-east-1\/s3\/aws4_request/);
  if(input.method==='HEAD')return {status:200,body:new Uint8Array()};
  if(input.method==='GET'&&url.searchParams.has('list-type')){
   const prefix=url.searchParams.get('prefix')!,contents=[...files.keys()].filter(key=>key.startsWith(prefix)).map(key=>`<Contents><Key>${encodeURIComponent(key)}</Key></Contents>`).join('');
   return {status:200,body:Buffer.from(`<ListBucketResult><IsTruncated>false</IsTruncated>${contents}</ListBucketResult>`)};
  }
  if(input.method==='GET')return {status:files.has(name)?200:404,body:files.get(name)??new Uint8Array()};
  if(input.method==='PUT'){files.set(name,input.body!);return {status:200,body:new Uint8Array()};}
  files.delete(name);return {status:204,body:new Uint8Array()};
 };
 const values=new Map<string,string>(),storage=new RecoverableBatchStorage({getString:key=>values.get(key),getAllKeys:()=>[...values.keys()],set:(key,value)=>{values.set(key,value);}});
 const encrypt=(data:Uint8Array,key:Uint8Array,iv:Uint8Array)=>{const cipher=createCipheriv('aes-256-ctr',key,iv);return Buffer.concat([cipher.update(data),cipher.final()]);};
 const decrypt=(data:Uint8Array,key:Uint8Array,iv:Uint8Array)=>{const cipher=createDecipheriv('aes-256-ctr',key,iv);return Buffer.concat([cipher.update(data),cipher.final()]);};
 const checksum=(data:Uint8Array)=>createHash('md5').update(data).digest('hex'),remote=new S3Remote(config,crypto,request,now);
 const result=await new ReaderSyncRunner().run({storage,remote,remoteScope:'isolated-s3/bucket',encrypt,decrypt,checksum,timestamp:100,clock:{deviceId:'local',mergeNow:1,conflictNow:1,linkNow:1,folderNow:1,newSyncId:()=>{throw Error('不应生成 ID');}}});
 assert.equal(result.md5,await remote.readMd5());assert.equal(result.md5,checksum(await remote.readFile(result.path)));
 const key=Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),iv=Buffer.from('7qFwTxwH&iyuw35f');
 const decoded=JSON.parse(brotliDecompressSync(decrypt(await remote.readFile(result.path),key,iv)).toString());assert.equal(decoded.version,'v1');assert.deepEqual(decoded.histories,[]);
});
