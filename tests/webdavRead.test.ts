import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Buffer} from 'node:buffer';
import {createFetchDavRequest,WebDavRead,type DavRequest} from '../src/sync/webdavRead';
import {selectRemoteComicFile} from '../src/sync/remoteComicFiles';

const xml=(...entries:{href:string;directory?:boolean}[])=>Buffer.from(`<?xml version="1.0"?><D:multistatus xmlns:D="DAV:">${entries.map(e=>`<D:response><D:href>${e.href}</D:href><D:propstat><D:prop><D:resourcetype>${e.directory?'<D:collection/>':''}</D:resourcetype></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>`).join('')}</D:multistatus>`);
test('读取 WebDAV 目录、校验文件与嵌套漫画快照',async()=>{
  const calls:string[]=[],request:DavRequest=async input=>{
    calls.push(`${input.method} ${input.url}`);assert.equal(input.headers.Authorization,`Basic ${Buffer.from('user:pass').toString('base64')}`);
    const path=new URL(input.url).pathname;
    if(input.method==='PROPFIND'){
      assert.equal(input.headers.Depth,'1');
      if(path==='/dav/Breeze_v1/')return {status:207,body:xml({href:'/dav/Breeze_v1/',directory:true},{href:'/dav/Breeze_v1/nested/',directory:true},{href:'/dav/Breeze_v1/comic_1.bin'})};
      if(path==='/dav/Breeze_v1/nested/')return {status:207,body:xml({href:'/dav/Breeze_v1/nested/',directory:true},{href:'/dav/Breeze_v1/nested/comic_2.bin'})};
      return {status:404,body:new Uint8Array()};
    }
    if(path.endsWith('/comic.md5'))return {status:200,body:Buffer.from(' checksum \n')};
    return {status:200,body:Buffer.from(path.endsWith('2.bin')?'wrong':'right')};
  };
  const dav=new WebDavRead('https://example.invalid/dav','user','pass',request),paths=await dav.listFiles(),md5=await dav.readMd5();
  assert.deepEqual(paths,['/Breeze_v1/comic_1.bin','/Breeze_v1/nested','/Breeze_v1/nested/comic_2.bin']);assert.equal(md5,'checksum');
  const selected=await selectRemoteComicFile({paths,md5,download:path=>dav.readFile(path),checksum:bytes=>Buffer.from(bytes).toString()==='right'?'checksum':'bad'});
  assert.equal(selected?.path,'/Breeze_v1/comic_1.bin');assert.ok(calls.includes('GET https://example.invalid/dav/Breeze_v1/nested/comic_2.bin'));
});
test('拒绝异常 XML、无关目录和路径穿越，缺少校验文件不产生请求数据',async()=>{
  const bad=new WebDavRead('https://example.invalid','user','pass',async()=>({status:207,body:Buffer.from('<bad>')}));await assert.rejects(bad.listFiles(),/格式无效/);
  const dav=new WebDavRead('https://example.invalid','user','pass',async()=>({status:404,body:new Uint8Array()}));
  assert.equal(await dav.readMd5(),'');await assert.rejects(dav.readFile('/Breeze_v1/../private'),/不属于同步目录/);await assert.rejects(dav.readFile('/other/a'),/不属于同步目录/);
});
test('宿主 URL 对无基址路径返回根目录时仍保留 WebDAV 路径',async()=>{
  const original=globalThis.URL;
  const dav=new WebDavRead('https://example.invalid','user','pass',async input=>({status:input.url.endsWith('/comic_1.bin')?200:404,body:Uint8Array.of(7)}));
  try{
    globalThis.URL=class extends original {constructor(input:string|URL,base?:string|URL){super(typeof input==='string'&&input.startsWith('/')?'https://example.invalid/':input,base);}} as typeof URL;
    assert.deepEqual([...await dav.readFile('/Breeze_v1/comic_1.bin')],[7]);
  }finally{globalThis.URL=original;}
});
test('拒绝编码分隔符、二次编码及查询片段，避免同步路径逃出目录',async()=>{
  let calls=0;const dav=new WebDavRead('https://example.invalid','user','pass',async()=>{calls++;return {status:200,body:new Uint8Array()};});
  for(const path of ['/Breeze_v1/a%2F..%2Fsecret','/Breeze_v1/a%5c..%5csecret','/Breeze_v1/%252e%252e%252fsecret','/Breeze_v1/comic_1.bin?x=1','/Breeze_v1/comic_1.bin#fragment']){
    await assert.rejects(dav.readFile(path),/不属于同步目录/);
    await assert.rejects(dav.uploadFile(path,Uint8Array.of(1)),/不属于同步目录/);
    await assert.rejects(dav.deleteFiles([path]),/不属于同步目录/);
  }
  assert.equal(calls,0);
});
test('WebDAV 列表拒绝包含编码路径分隔符的 href',async()=>{
 const dav=new WebDavRead('https://example.invalid','user','pass',async()=>({status:207,body:xml({href:'/Breeze_v1/a%2f..%2fsecret',directory:true})}));
 await assert.rejects(dav.listFiles(),/不属于同步目录/);
});
test('递归读取不同 HTTP 版本的成功目录属性，忽略失败的目录属性',async()=>{
 const calls:string[]=[];
 const entry=(href:string,status:string)=>`<D:response><D:href>${href}</D:href><D:propstat><D:prop><D:resourcetype><D:collection/></D:resourcetype></D:prop><D:status>${status}</D:status></D:propstat></D:response>`;
 const dav=new WebDavRead('https://example.invalid','user','pass',async input=>{
  const path=new URL(input.url).pathname;calls.push(path);
  if(path==='/Breeze_v1/')return {status:207,body:Buffer.from(`<D:multistatus xmlns:D="DAV:">${entry('/Breeze_v1/h1/','HTTP/1.0 200 OK')}${entry('/Breeze_v1/h2/','HTTP/2 200')}${entry('/Breeze_v1/failed/','HTTP/1.1 404 Not Found')}</D:multistatus>`)};
  if(path==='/Breeze_v1/h1/'||path==='/Breeze_v1/h2/')return {status:207,body:xml({href:`${path}comic_1.bin`})};
  return {status:404,body:new Uint8Array()};
 });
 const paths=await dav.listFiles();
 assert.ok(paths.includes('/Breeze_v1/h1/comic_1.bin'));assert.ok(paths.includes('/Breeze_v1/h2/comic_1.bin'));
 assert.ok(!calls.includes('/Breeze_v1/failed/'));
});
test('fetch 请求保留方法、请求体、状态码和二进制响应',async()=>{
  let received:RequestInit|undefined;
  const request=createFetchDavRequest(async (_url,options)=>{received=options;return new Response(Uint8Array.of(1,2,3),{status:207});});
  const response=await request({url:'https://example.invalid/dav',method:'PROPFIND',headers:{Depth:'1'},body:'<propfind/>'});
  assert.equal(received?.method,'PROPFIND');assert.equal(received?.body,'<propfind/>');assert.equal(response.status,207);assert.deepEqual([...response.body],[1,2,3]);
});
test('文件请求对可重试状态最多尝试三次，404 立即失败',async()=>{
  let attempts=0,waits=0;
  const dav=new WebDavRead('https://example.invalid','user','pass',async()=>({status:++attempts<3?503:200,body:Uint8Array.of(7)}),async()=>{waits++;});
  assert.deepEqual([...await dav.readFile('/Breeze_v1/comic_1.bin')],[7]);assert.equal(attempts,3);assert.equal(waits,2);
  attempts=0;const missing=new WebDavRead('https://example.invalid','user','pass',async()=>{attempts++;return {status:404,body:new Uint8Array()};},async()=>{});
  await assert.rejects(missing.readFile('/Breeze_v1/comic_1.bin'),/404/);assert.equal(attempts,1);
});
test('创建目录、上传二进制并从深到浅去重删除，禁止删除同步根目录',async()=>{
  const calls:{method:string;url:string;body?:string|Uint8Array;headers:Record<string,string>}[]=[];
  const dav=new WebDavRead('https://example.invalid','user','pass',async request=>{
    calls.push(request);return {status:request.method==='PROPFIND'?404:request.method==='MKCOL'?201:request.method==='PUT'?201:204,body:new Uint8Array()};
  });
  await dav.ensureRemoteReady();await dav.uploadFile('/Breeze_v1/comic_1.bin',Uint8Array.of(1,2));
  await dav.deleteFiles(['/Breeze_v1/a','/Breeze_v1/a/b','/Breeze_v1/a/b','/Breeze_v1']);
  assert.deepEqual(calls.map(item=>`${item.method} ${new URL(item.url).pathname}`),['PROPFIND /Breeze_v1/','MKCOL /Breeze_v1/','PUT /Breeze_v1/comic_1.bin','DELETE /Breeze_v1/a/b','DELETE /Breeze_v1/a']);
  assert.deepEqual([...calls[2].body as Uint8Array],[1,2]);assert.equal(calls[2].headers['Content-Type'],'application/octet-stream');
  await assert.rejects(dav.uploadFile('/Breeze_v1',new Uint8Array()),/不能覆盖/);
  await assert.rejects(dav.deleteFiles(['/other/file']),/不属于/);
});
