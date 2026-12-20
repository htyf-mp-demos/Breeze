import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {createHash,createCipheriv,createDecipheriv} from 'node:crypto';
import {brotliCompressSync} from 'node:zlib';
import {createFetchDavRequest,WebDavRead} from '../src/sync/webdavRead';
import {selectRemoteComicFile} from '../src/sync/remoteComicFiles';
import {previewComicSync} from '../src/sync/previewComicSync';
import {historyToSync} from '../src/sync/comicRecordCodec';
import {publishComicSnapshot} from '../src/sync/publishComicSnapshot';

test('本机 HTTP 服务验证 WebDAV 目录、认证、校验和文件读取',async()=>{
  const bytes=Buffer.from('隔离的模拟漫画数据'),md5=createHash('md5').update(bytes).digest('hex'),requests:string[]=[];
  const server=createServer((req,res)=>{
    requests.push(`${req.method} ${req.url}`);
    if(req.headers.authorization!==`Basic ${Buffer.from('test:secret').toString('base64')}`){res.writeHead(401).end();return;}
    if(req.method==='PROPFIND'&&req.url==='/dav/Breeze_v1/'){
      res.writeHead(207,{'content-type':'text/xml'}).end('<D:multistatus xmlns:D="DAV:"><D:response><D:href>/dav/Breeze_v1/</D:href><D:propstat><D:prop><D:resourcetype><D:collection/></D:resourcetype></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response><D:response><D:href>/dav/Breeze_v1/comic_42.bin</D:href><D:propstat><D:prop><D:resourcetype/></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response></D:multistatus>');return;
    }
    if(req.method==='GET'&&req.url==='/dav/Breeze_v1/comic.md5'){res.writeHead(200).end(md5);return;}
    if(req.method==='GET'&&req.url==='/dav/Breeze_v1/comic_42.bin'){res.writeHead(200).end(bytes);return;}
    res.writeHead(404).end();
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const dav=new WebDavRead(`http://127.0.0.1:${(server.address() as AddressInfo).port}/dav`,'test','secret',createFetchDavRequest());
    const paths=await dav.listFiles(),expected=await dav.readMd5(),selected=await selectRemoteComicFile({paths,md5:expected,download:path=>dav.readFile(path),checksum:data=>createHash('md5').update(data).digest('hex')});
    assert.equal(selected?.path,'/Breeze_v1/comic_42.bin');assert.deepEqual(Buffer.from(selected!.bytes),bytes);assert.equal(requests.filter(value=>value.startsWith('GET ')).length,2);
  }finally{await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});

test('本机 WebDAV 到加密历史预览的完整只读链路',async()=>{
  const history={source:'p',comicId:'book',title:'漫画',description:'简介',cover:{},creator:{},titleMeta:[],metadata:[],chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,createdAt:'2026-01-01T00:00:00Z',lastReadAt:'2026-01-02T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',deleted:false};
  const payload=Buffer.from(JSON.stringify({version:'v1',histories:[historyToSync(history)],favorites:[],folders:[],links:[],follows:[],readPreferences:[]}));
  const cipher=createCipheriv('aes-256-ctr',Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),Buffer.from('7qFwTxwH&iyuw35f'));
  const encrypted=Buffer.concat([cipher.update(brotliCompressSync(payload)),cipher.final()]),md5=createHash('md5').update(encrypted).digest('hex');
  const server=createServer((req,res)=>{
    if(req.method==='PROPFIND'&&req.url==='/Breeze_v1/'){res.writeHead(207).end('<D:multistatus xmlns:D="DAV:"><D:response><D:href>/Breeze_v1/comic_1.bin</D:href><D:propstat><D:prop><D:resourcetype/></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response></D:multistatus>');return;}
    if(req.method==='GET'&&req.url==='/Breeze_v1/comic.md5'){res.writeHead(200).end(md5);return;}
    if(req.method==='GET'&&req.url==='/Breeze_v1/comic_1.bin'){res.writeHead(200).end(encrypted);return;}
    res.writeHead(404).end();
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const dav=new WebDavRead(`http://127.0.0.1:${(server.address() as AddressInfo).port}`,'test','secret',createFetchDavRequest());
    const preview=await previewComicSync(dav,(data,key,iv)=>{const d=createDecipheriv('aes-256-ctr',key,iv);return Buffer.concat([d.update(data),d.final()]);},data=>createHash('md5').update(data).digest('hex'));
    assert.deepEqual(preview?.histories,[history]);assert.equal(preview?.path,'/Breeze_v1/comic_1.bin');
  }finally{await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});

test('本机模拟 WebDAV 接收目录创建、二进制上传和删除',async()=>{
  let created=false;const files=new Map<string,Buffer>();
  const server=createServer((req,res)=>{
    if(req.headers.authorization!==`Basic ${Buffer.from('test:secret').toString('base64')}`){res.writeHead(401).end();return;}
    if(req.method==='PROPFIND'&&req.url==='/Breeze_v1/'){res.writeHead(created?207:404).end();return;}
    if(req.method==='MKCOL'&&req.url==='/Breeze_v1/'){created=true;res.writeHead(201).end();return;}
    if(req.method==='PUT'){const chunks:Buffer[]=[];req.on('data',chunk=>chunks.push(chunk));req.on('end',()=>{files.set(req.url!,Buffer.concat(chunks));res.writeHead(201).end();});return;}
    if(req.method==='DELETE'){files.delete(req.url!);res.writeHead(204).end();return;}
    res.writeHead(404).end();
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const dav=new WebDavRead(`http://127.0.0.1:${(server.address() as AddressInfo).port}`,'test','secret',createFetchDavRequest());
    await dav.ensureRemoteReady();assert.equal(created,true);await dav.uploadFile('/Breeze_v1/comic_5.bin',Uint8Array.of(0,1,255));
    assert.deepEqual(files.get('/Breeze_v1/comic_5.bin'),Buffer.from([0,1,255]));await dav.deleteFiles(['/Breeze_v1/comic_5.bin']);assert.equal(files.size,0);
  }finally{await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});

test('本机模拟服务按快照、校验值、清理顺序完成提交',async()=>{
  const files=new Map<string,Buffer>([1,2,3,4].map(i=>[`/Breeze_v1/comic_${i}.bin`,Buffer.of(i)])),events:string[]=[];
  const server=createServer((req,res)=>{
    const path=req.url!;events.push(`${req.method} ${path}`);
    if(req.method==='PROPFIND'&&path==='/'){res.writeHead(207).end('<D:multistatus xmlns:D="DAV:"/>');return;}
    if(req.method==='PROPFIND'&&path==='/Breeze_v1/'){
      const entries=[...files.keys()].map(key=>`<D:response><D:href>${key}</D:href><D:propstat><D:prop><D:resourcetype/></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>`).join('');
      res.writeHead(207).end(`<D:multistatus xmlns:D="DAV:">${entries}</D:multistatus>`);return;
    }
    if(req.method==='PUT'){const chunks:Buffer[]=[];req.on('data',chunk=>chunks.push(chunk));req.on('end',()=>{files.set(path,Buffer.concat(chunks));res.writeHead(201).end();});return;}
    if(req.method==='DELETE'){files.delete(path);res.writeHead(204).end();return;}
    res.writeHead(404).end();
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const dav=new WebDavRead(`http://127.0.0.1:${(server.address() as AddressInfo).port}`,'test','secret',createFetchDavRequest()),payload=Buffer.from('snapshot');
    const result=await publishComicSnapshot({remote:dav,payload,timestamp:5,checksum:data=>createHash('md5').update(data).digest('hex')});
    assert.deepEqual(files.get(result.path),payload);assert.equal(files.get('/Breeze_v1/comic.md5')?.toString(),result.md5);
    assert.equal(files.has('/Breeze_v1/comic_1.bin'),false);assert.equal(files.has('/Breeze_v1/comic_2.bin'),false);
    assert.ok(events.indexOf('PUT /Breeze_v1/comic_5.bin')<events.indexOf('PUT /Breeze_v1/comic.md5'));assert.ok(events.indexOf('PUT /Breeze_v1/comic.md5')<events.indexOf('DELETE /Breeze_v1/comic_1.bin'));
  }finally{await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});
