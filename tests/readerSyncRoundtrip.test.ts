import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {createCipheriv,createDecipheriv,createHash} from 'node:crypto';
import {brotliCompressSync,brotliDecompressSync} from 'node:zlib';
import {WebDavRead,createFetchDavRequest} from '../src/sync/webdavRead';
import {previewComicSync} from '../src/sync/previewComicSync';
import {historyToSync} from '../src/sync/comicRecordCodec';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {ReaderSyncRunner} from '../src/sync/runReaderSync';
import {ReaderSyncService} from '../src/sync/readerSyncService';
import {subscribeReaderSync} from '../src/sync/readerSyncEvents';
import {readComicPreference,writeComicPreference} from '../src/reader/comicPreference';

const encrypt=(bytes:Uint8Array,key:Uint8Array,iv:Uint8Array)=>{const c=createCipheriv('aes-256-ctr',key,iv);return Buffer.concat([c.update(bytes),c.final()]);};
const decrypt=(bytes:Uint8Array,key:Uint8Array,iv:Uint8Array)=>{const c=createDecipheriv('aes-256-ctr',key,iv);return Buffer.concat([c.update(bytes),c.final()]);};
const checksum=(bytes:Uint8Array)=>createHash('md5').update(bytes).digest('hex');
const history={source:'p',comicId:'c',title:'漫画',description:'简介',cover:{},creator:{},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',deleted:false,chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,lastReadAt:'2026-01-02T00:00:00Z'};
const folder={syncId:'folder',parentSyncId:null,uniqueKey:'|收藏|favorite',name:'收藏',typeData:'favorite',versionVectorJson:'{"remote":1}',deletedAt:null,createdAt:1,updatedAt:2};
const link={uniqueKey:'p:c|folder|favorite',comicUniqueKey:'p:c',folderSyncId:'folder',typeData:'favorite',versionVectorJson:'{"remote":1}',deletedAt:null,createdAt:1,updatedAt:2};
const follow={uniqueKey:'p:c',source:'p',comicId:'c',title:'漫画',description:'',cover:'{}',creator:'{}',titleMeta:'[]',metadata:'[]',lastChapterCount:1,detectedChapterCount:2,detectedChapterTitle:'',hasUpdate:true,updateTime:'2026-01-02T00:00:00Z',deleted:false,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',schemaVersion:1};

test('本机 WebDAV 模拟服务完成读取、合并、编码、写入和再读取',async()=>{
  const cloud={version:'v1',histories:[historyToSync({...history,pageIndex:7,updatedAt:'2099-01-01T00:00:00Z'})],favorites:[],follows:[follow],folders:[folder],links:[link],readPreferences:[{uniqueKey:'p:c',source:'p',comicId:'c',updatedAt:'2099-01-01T00:00:00Z',deleted:false,overridesJson:'{"readMode":2,"volumeKeyPageTurn":false}'}]};
  const key=Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),iv=Buffer.from('7qFwTxwH&iyuw35f'),initial=encrypt(brotliCompressSync(Buffer.from(JSON.stringify(cloud))),key,iv);
  const files=new Map<string,Buffer>([['/Breeze_v1/comic_1.bin',initial],['/Breeze_v1/comic.md5',Buffer.from(checksum(initial))]]);
  const server=createServer((req,res)=>{
    const path=req.url!;
    if(req.method==='PROPFIND'&&path==='/'){res.writeHead(207).end('<D:multistatus xmlns:D="DAV:"/>');return;}
    if(req.method==='PROPFIND'&&path==='/Breeze_v1/'){
      const entries=[...files.keys()].map(item=>`<D:response><D:href>${item}</D:href><D:propstat><D:prop><D:resourcetype/></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>`).join('');
      res.writeHead(207).end(`<D:multistatus xmlns:D="DAV:">${entries}</D:multistatus>`);return;
    }
    if(req.method==='GET'){const data=files.get(path);if(data)res.writeHead(200).end(data);else res.writeHead(404).end();return;}
    if(req.method==='PUT'){const chunks:Buffer[]=[];req.on('data',chunk=>chunks.push(chunk));req.on('end',()=>{files.set(path,Buffer.concat(chunks));res.writeHead(201).end();});return;}
    if(req.method==='DELETE'){files.delete(path);res.writeHead(204).end();return;}
    res.writeHead(404).end();
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const dav=new WebDavRead(`http://127.0.0.1:${(server.address() as AddressInfo).port}`,'test','secret',createFetchDavRequest());
    const before=await previewComicSync(dav,decrypt,checksum);assert.ok(before);
    const values=new Map<string,string>(),storage=new RecoverableBatchStorage({getString:key=>values.get(key),getAllKeys:()=>[...values.keys()],set:(key,value)=>{values.set(key,value);}});
    storage.set('reader-history:v1:["p","c"]',JSON.stringify(history));
    const result=await new ReaderSyncRunner().run({storage,remote:dav,remoteScope:'isolated-webdav',encrypt,decrypt,checksum,timestamp:2,clock:{deviceId:'device',mergeNow:10,conflictNow:11,linkNow:12,folderNow:13,newSyncId:()=>{throw Error('不应生成 ID');}}});
    const independentlyDecoded=JSON.parse(brotliDecompressSync(decrypt(files.get(result.path)!,key,iv)).toString('utf8'));
    assert.equal(independentlyDecoded.histories[0].pageIndex,7);assert.equal(independentlyDecoded.links[0].folderSyncId,'folder');
    const after=await previewComicSync(dav,decrypt,checksum);assert.equal(after?.histories[0].pageIndex,7);assert.equal(after?.readPreferences[0].preference.mode,'rtl');
    assert.equal(files.get('/Breeze_v1/comic.md5')?.toString(),checksum(files.get(result.path)!));
    const historyKey='reader-history:v1:["p","c"]',local=JSON.parse(storage.getString(historyKey)!);
    storage.set(historyKey,JSON.stringify({...local,pageIndex:4}));
    const manual=await new ReaderSyncRunner().upload({storage,remote:dav,remoteScope:'isolated-webdav',encrypt,checksum,timestamp:3});
    const manualPayload=JSON.parse(brotliDecompressSync(decrypt(files.get(manual.path)!,key,iv)).toString('utf8'));
    assert.equal(manualPayload.histories[0].pageIndex,4);assert.equal((await previewComicSync(dav,decrypt,checksum))?.histories[0].pageIndex,4);
    assert.equal(files.get('/Breeze_v1/comic.md5')?.toString(),checksum(files.get(manual.path)!));
    let currentTime=4;
    const service=new ReaderSyncService({storage,remote:()=>dav,encrypt,decrypt,checksum,sha256:text=>createHash('sha256').update(text).digest('hex'),now:()=>currentTime++,randomId:()=> 'device-id'});
    let refreshes=0;const unsubscribe=subscribeReaderSync(()=>refreshes++);
    const destination={type:'webdav' as const,url:'http://127.0.0.1:1234',username:'test',password:'secret'};
    storage.set(historyKey,JSON.stringify({...JSON.parse(storage.getString(historyKey)!),pageIndex:5}));
    await service.upload(destination);assert.equal(refreshes,0);assert.equal((await previewComicSync(dav,decrypt,checksum))?.histories[0].pageIndex,5);
    storage.set(historyKey,JSON.stringify({...JSON.parse(storage.getString(historyKey)!),pageIndex:1,updatedAt:'2000-01-01T00:00:00Z'}));
    assert.equal(await service.download(destination),true);assert.equal(refreshes,1);assert.equal(JSON.parse(storage.getString(historyKey)!).pageIndex,5);
    assert.equal(storage.getString('reader:sync:device-id:v1'),'device-id');
    await service.sync(destination);assert.equal(refreshes,2);unsubscribe();assert.equal((await previewComicSync(dav,decrypt,checksum))?.histories[0].pageIndex,5);
    // 第二个独立存储模拟另一台设备，不共享本地状态或设备 ID。
    const valuesB=new Map<string,string>(),storageB=new RecoverableBatchStorage({getString:key=>valuesB.get(key),getAllKeys:()=>[...valuesB.keys()],set:(key,value)=>{valuesB.set(key,value);}});
    const serviceB=new ReaderSyncService({storage:storageB,remote:()=>dav,encrypt,decrypt,checksum,sha256:text=>createHash('sha256').update(text).digest('hex'),now:()=>currentTime++,randomId:()=> 'device-b'});
    assert.equal(await serviceB.download(destination),true);assert.equal(JSON.parse(storageB.getString(historyKey)!).pageIndex,5);
    storageB.set(historyKey,JSON.stringify({...JSON.parse(storageB.getString(historyKey)!),pageIndex:9,updatedAt:'2100-01-01T00:00:00Z'}));
    writeComicPreference(storageB,'p','other',{mode:'ltr',double:true});
    await serviceB.sync(destination);assert.equal(await service.download(destination),true);
    assert.equal(JSON.parse(storage.getString(historyKey)!).pageIndex,9);
    assert.deepEqual(readComicPreference(storage,'p','other'),{mode:'ltr',double:true});
    assert.notEqual(storage.getString('reader:sync:device-id:v1'),storageB.getString('reader:sync:device-id:v1'));
  }finally{await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});
