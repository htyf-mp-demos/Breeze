import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv,createDecipheriv,createHash} from 'node:crypto';
import {brotliCompressSync,brotliDecompressSync} from 'node:zlib';
import {ReaderSyncRunner,ReaderSyncPublishError} from '../src/sync/runReaderSync';
import {ComicSnapshotCleanupError} from '../src/sync/publishComicSnapshot';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {historyToSync} from '../src/sync/comicRecordCodec';
import {recordComicPublish,recoverComicPublish} from '../src/sync/recoverComicPublish';
import {readerSyncScope} from '../src/sync/readerSyncScope';

const key=Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),iv=Buffer.from('7qFwTxwH&iyuw35f');
const encrypt=(data:Uint8Array,k:Uint8Array,v:Uint8Array)=>{const c=createCipheriv('aes-256-ctr',k,v);return Buffer.concat([c.update(data),c.final()]);};
const decrypt=(data:Uint8Array,k:Uint8Array,v:Uint8Array)=>{const c=createDecipheriv('aes-256-ctr',k,v);return Buffer.concat([c.update(data),c.final()]);};
const checksum=(data:Uint8Array)=>createHash('md5').update(data).digest('hex');
const history={source:'p',comicId:'c',title:'漫画',description:'简介',cover:{},creator:{},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',deleted:false,chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,lastReadAt:'2026-01-02T00:00:00Z'};
const historyKey='reader-history:v1:["p","c"]';
const clock={deviceId:'local',mergeNow:10,conflictNow:11,linkNow:12,folderNow:13,newSyncId:()=>{throw Error('不应生成 ID');}};

function fixture(){
 const values=new Map<string,string>([[historyKey,JSON.stringify(history)]]);
 const backend={getString:(k:string)=>values.get(k),getAllKeys:()=>[...values.keys()],set:(k:string,v:string)=>{values.set(k,v);}};
 const storage=new RecoverableBatchStorage(backend);
 const cloud={version:'v1',histories:[historyToSync({...history,pageIndex:7,updatedAt:'2099-01-01T00:00:00Z'})],favorites:[],follows:[],folders:[],links:[],readPreferences:[]};
 const initial=encrypt(brotliCompressSync(Buffer.from(JSON.stringify(cloud))),key,iv);
 const files=new Map<string,Uint8Array>([['/Breeze_v1/comic_1.bin',initial]]);let md5=checksum(initial),writes=0;
 const remote={testConnection:async()=>{},ensureRemoteReady:async()=>{},listFiles:async()=>[...files.keys()],readMd5:async()=>md5,readFile:async(path:string)=>{const data=files.get(path);if(!data)throw Error('missing');return data;},
  uploadFile:async(path:string,data:Uint8Array)=>{writes++;if(path.endsWith('comic.md5'))md5=Buffer.from(data).toString();else files.set(path,data);},deleteFiles:async(paths:readonly string[])=>{for(const path of paths)files.delete(path);}};
 return {values,backend,storage,remote,files,get writes(){return writes;},get md5(){return md5;},changeMd5:(value='changed')=>{md5=value;}};
}
const options=(f:ReturnType<typeof fixture>)=>({storage:f.storage,remote:f.remote,remoteScope:'isolated-server/bucket',encrypt,decrypt,checksum,clock,timestamp:2});

test('完整自动同步先合并本地再上传合并后的数据',async()=>{
 const f=fixture(),result=await new ReaderSyncRunner().run(options(f));
 assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,7);assert.equal(result.md5,f.md5);
 const decoded=JSON.parse(brotliDecompressSync(decrypt(f.files.get(result.path)!,key,iv)).toString());
 assert.equal(decoded.histories[0].pageIndex,7);assert.equal(f.writes,2);
});

test('自动同步合并结果未变化时不重复上传，且返回已校验的远端快照',async()=>{
 const f=fixture(),runner=new ReaderSyncRunner(),first=await runner.run(options(f));const writes=f.writes;
 const second=await runner.run({...options(f),timestamp:2});
 assert.deepEqual(second,first);assert.equal(f.writes,writes);assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,7);
});

test('将本地合并到与远端相同的结果时仍提交本地且不上传',async()=>{
 const f=fixture(),runner=new ReaderSyncRunner();const first=await runner.run(options(f));
 f.values.set(historyKey,JSON.stringify({...history,pageIndex:3}));const writes=f.writes;
 const second=await runner.run({...options(f),timestamp:3});
 assert.deepEqual(second,first);assert.equal(f.writes,writes);assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,7);
});

test('远端在跳过上传前发生变化仍拒绝提交本地',async()=>{
 const f=fixture(),runner=new ReaderSyncRunner();await runner.run(options(f));const list=f.remote.listFiles;let calls=0;
 f.values.set(historyKey,JSON.stringify({...history,pageIndex:3}));
 f.remote.listFiles=async()=>{if(++calls===2)f.changeMd5('f'.repeat(32));return list();};
 await assert.rejects(()=>runner.run({...options(f),timestamp:3}),/远端同步数据已变化/);assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,3);
});

test('准备后远端或本地变化时不提交、不上传',async()=>{
 const a=fixture(),list=a.remote.listFiles;let calls=0;
 a.remote.listFiles=async()=>{if(++calls===2)a.changeMd5();return list();};
 await assert.rejects(()=>new ReaderSyncRunner().run(options(a)),/远端同步数据已变化/);
 assert.equal(JSON.parse(a.values.get(historyKey)!).pageIndex,3);assert.equal(a.writes,0);
 const b=fixture(),listB=b.remote.listFiles;let callsB=0;
 b.remote.listFiles=async()=>{if(++callsB===2)b.values.set(historyKey,JSON.stringify({...history,pageIndex:4}));return listB();};
 await assert.rejects(()=>new ReaderSyncRunner().run(options(b)),/同步快照已变化/);
 assert.equal(JSON.parse(b.values.get(historyKey)!).pageIndex,4);assert.equal(b.writes,0);
});

test('同名快照已存在时不覆盖旧数据或提交本地合并',async()=>{
 const f=fixture();await assert.rejects(()=>new ReaderSyncRunner().run({...options(f),timestamp:1}),/时间冲突/);
 assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,3);assert.equal(f.writes,0);
});

test('上传失败明确报告本地已合并，重试可完成',async()=>{
 const f=fixture(),upload=f.remote.uploadFile;let fail=true;
 f.remote.uploadFile=async(path,data)=>{if(fail){fail=false;throw Error('断网');}return upload(path,data);};
 const runner=new ReaderSyncRunner();await assert.rejects(()=>runner.run(options(f)),ReaderSyncPublishError);
 assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,7);assert.equal(f.writes,0);
 await runner.run(options(f));assert.equal(f.writes,2);
});

test('校验文件上传失败后仍可从旧快照重试',async()=>{
 const f=fixture(),upload=f.remote.uploadFile;let fail=true;
 f.remote.uploadFile=async(path,data)=>{if(fail&&path.endsWith('comic.md5')){fail=false;throw Error('断网');}return upload(path,data);};
 const runner=new ReaderSyncRunner();await assert.rejects(()=>runner.run(options(f)),ReaderSyncPublishError);
 assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,7);
 assert.ok(f.files.has('/Breeze_v1/comic_2.bin'));
 const recovered=await runner.run({...options(f),timestamp:3});
 assert.equal(recovered.path,'/Breeze_v1/comic_2.bin');assert.equal(f.md5,checksum(f.files.get(recovered.path)!));assert.equal(f.files.has('/Breeze_v1/comic_3.bin'),false);
});

test('首次同步的校验文件上传中断后可在重启协调器后恢复',async()=>{
 const f=fixture();f.files.clear();f.changeMd5('');const upload=f.remote.uploadFile;let fail=true;
 f.remote.uploadFile=async(path,data)=>{if(fail&&path.endsWith('comic.md5')){fail=false;throw Error('断网');}return upload(path,data);};
 await assert.rejects(()=>new ReaderSyncRunner().run(options(f)),ReaderSyncPublishError);
 assert.equal(f.md5,'');assert.ok(f.files.has('/Breeze_v1/comic_2.bin'));
 const recovered=await new ReaderSyncRunner().run({...options(f),timestamp:3});
 assert.equal(recovered.path,'/Breeze_v1/comic_2.bin');assert.equal(f.md5,checksum(f.files.get(recovered.path)!));assert.equal(f.files.has('/Breeze_v1/comic_3.bin'),false);
});

test('中断上传后远端变化或切换远端时不写校验文件',async()=>{
 for(const change of ['scope','file','md5'] as const){
  const f=fixture();f.files.clear();f.changeMd5('');const upload=f.remote.uploadFile;
  f.remote.uploadFile=async(path,data)=>{if(path.endsWith('comic.md5'))throw Error('断网');return upload(path,data);};
  await assert.rejects(()=>new ReaderSyncRunner().run(options(f)),ReaderSyncPublishError);
  f.remote.uploadFile=upload;
  if(change==='file')f.files.set('/Breeze_v1/comic_8.bin',Buffer.from('另一设备'));
  if(change==='md5')f.changeMd5('f'.repeat(32));
  const writes=f.writes;
  await assert.rejects(()=>new ReaderSyncRunner().run({...options(f),timestamp:3,remoteScope:change==='scope'?'other-server':options(f).remoteScope}),/远端|其他远端/);
  assert.equal(f.writes,writes);
 }
});

test('以配置生成的远端标识可阻止另一账号恢复未完成上传',async()=>{
 const f=fixture(),hash=(text:string)=>createHash('sha256').update(text).digest('hex');
 const config={type:'webdav' as const,url:'https://example.com/dav/',username:'alice',password:'secret'};
 const scope=readerSyncScope(config,hash),other=readerSyncScope({...config,username:'bob'},hash);
 recordComicPublish(f.storage,{scope,path:'/Breeze_v1/comic_2.bin',md5:'a'.repeat(32),previousMd5:f.md5,previousFiles:[...f.files.keys()]});
 await assert.rejects(()=>recoverComicPublish(f.storage,other,f.remote,checksum),/其他远端/);assert.equal(f.writes,0);
 await recoverComicPublish(f.storage,readerSyncScope({...config,password:'changed'},hash),f.remote,checksum);
 assert.equal(f.storage.getString('reader:sync:pending-publish:v1'),'');
});

test('中断后快照损坏不会提交校验值',async()=>{
 const f=fixture();f.files.clear();f.changeMd5('');const upload=f.remote.uploadFile;
 f.remote.uploadFile=async(path,data)=>{if(path.endsWith('comic.md5'))throw Error('断网');return upload(path,data);};
 await assert.rejects(()=>new ReaderSyncRunner().run(options(f)),ReaderSyncPublishError);
 f.remote.uploadFile=upload;f.files.set('/Breeze_v1/comic_2.bin',Buffer.from('损坏'));const writes=f.writes;
 await assert.rejects(()=>new ReaderSyncRunner().run({...options(f),timestamp:3}),/远端同步数据已变化/);
 assert.equal(f.md5,'');assert.equal(f.writes,writes);
});

test('校验文件已写入但响应丢失时可验证后重试',async()=>{
 const f=fixture();f.files.clear();f.changeMd5('');const upload=f.remote.uploadFile;let fail=true;
 f.remote.uploadFile=async(path,data)=>{await upload(path,data);if(fail&&path.endsWith('comic.md5')){fail=false;throw Error('响应丢失');}};
 await assert.rejects(()=>new ReaderSyncRunner().run(options(f)),ReaderSyncPublishError);
 assert.equal(f.md5,checksum(f.files.get('/Breeze_v1/comic_2.bin')!));
 const recovered=await new ReaderSyncRunner().run({...options(f),timestamp:3});
 assert.equal(recovered.path,'/Breeze_v1/comic_2.bin');assert.equal(f.md5,checksum(f.files.get(recovered.path)!));assert.equal(f.files.has('/Breeze_v1/comic_3.bin'),false);
});

test('新旧内容校验值相同且快照尚未上传时清除恢复记录',async()=>{
 const f=fixture();
 recordComicPublish(f.storage,{scope:options(f).remoteScope,path:'/Breeze_v1/comic_2.bin',md5:f.md5,previousMd5:f.md5,previousFiles:[...f.files.keys()]});
 await recoverComicPublish(f.storage,options(f).remoteScope,f.remote,checksum);
 assert.equal(f.writes,0);assert.equal(f.storage.getString('reader:sync:pending-publish:v1'),'');
});

test('快照已上传但清理失败时报告清理错误，并保留已提交的校验值',async()=>{
 const f=fixture(),initial=f.files.get('/Breeze_v1/comic_1.bin')!;
 for(const n of [3,4,5])f.files.set(`/Breeze_v1/comic_${n}.bin`,initial);
 f.remote.deleteFiles=async()=>{throw Error('删除失败');};
 await assert.rejects(()=>new ReaderSyncRunner().run(options(f)),error=>error instanceof ComicSnapshotCleanupError&&error.path==='/Breeze_v1/comic_2.bin');
 assert.equal(f.md5,checksum(f.files.get('/Breeze_v1/comic_2.bin')!));
 assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,7);
});

test('同一协调器拒绝重入，完成后可再次运行',async()=>{
 const f=fixture(),connect=f.remote.testConnection;let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});let first=true;
 f.remote.testConnection=async()=>{if(first){first=false;await gate;}return connect();};
 const runner=new ReaderSyncRunner(),pending=runner.run(options(f));
 await assert.rejects(()=>runner.run(options(f)),/正在进行/);release();await pending;
 await runner.run({...options(f),timestamp:3});
});

test('不同协调器共享存储时拒绝并发，失败后释放锁',async()=>{
 const f=fixture(),connect=f.remote.testConnection;let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});let first=true;
 f.remote.testConnection=async()=>{if(first){first=false;await gate;throw Error('连接失败');}return connect();};
 const pending=new ReaderSyncRunner().run(options(f));
 await assert.rejects(()=>new ReaderSyncRunner().run({...options(f),timestamp:3}),/正在进行/);
 release();await assert.rejects(()=>pending,/连接失败/);
 await new ReaderSyncRunner().run(options(f));assert.equal(f.writes,2);
});

test('不同包装器指向同一底层存储时上传、下载和自动同步互斥',async()=>{
 const f=fixture(),wrapped=new RecoverableBatchStorage(f.backend),nested=new RecoverableBatchStorage(wrapped),connect=f.remote.testConnection;let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});f.remote.testConnection=async()=>{await gate;return connect();};
 const pending=new ReaderSyncRunner().upload(options(f));
 await assert.rejects(()=>new ReaderSyncRunner().download({...options(f),storage:wrapped}),/正在进行/);
 await assert.rejects(()=>new ReaderSyncRunner().run({...options(f),storage:nested}),/正在进行/);
 release();await pending;
 f.remote.testConnection=connect;assert.equal(await new ReaderSyncRunner().download({...options(f),storage:wrapped}),true);
});

test('手动下载合并已校验的远端记录，但不上传或删除',async()=>{
 const f=fixture();let deletes=0;f.remote.deleteFiles=async()=>{deletes++;};
 assert.equal(await new ReaderSyncRunner().download(options(f)),true);
 assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,7);assert.equal(f.writes,0);assert.equal(deletes,0);
});

test('手动上传使用本地数据覆盖远端，不合并云端记录',async()=>{
 const f=fixture(),before=f.values.get(historyKey),result=await new ReaderSyncRunner().upload(options(f));
 const decoded=JSON.parse(brotliDecompressSync(decrypt(f.files.get(result.path)!,key,iv)).toString());
 assert.equal(decoded.histories[0].pageIndex,3);assert.equal(f.values.get(historyKey),before);assert.equal(f.md5,result.md5);assert.equal(f.writes,2);
});

test('手动上传在本地或远端发生变化时拒绝写入',async()=>{
 for(const side of ['local','remote'] as const){
  const f=fixture(),list=f.remote.listFiles;let calls=0;
  f.remote.listFiles=async()=>{if(++calls===2){if(side==='local')f.values.set(historyKey,JSON.stringify({...history,pageIndex:4}));else f.changeMd5('f'.repeat(32));}return list();};
  await assert.rejects(()=>new ReaderSyncRunner().upload(options(f)),/同步.*已变化/);assert.equal(f.writes,0);
 }
});

test('手动上传校验文件中断后能够恢复且不合并云端',async()=>{
 const f=fixture(),upload=f.remote.uploadFile;let fail=true;
 f.remote.uploadFile=async(path,data)=>{if(fail&&path.endsWith('comic.md5')){fail=false;throw Error('断网');}return upload(path,data);};
 await assert.rejects(()=>new ReaderSyncRunner().upload(options(f)),/断网/);
 assert.ok(f.files.has('/Breeze_v1/comic_2.bin'));
 const result=await new ReaderSyncRunner().upload({...options(f),timestamp:3});
 const decoded=JSON.parse(brotliDecompressSync(decrypt(f.files.get(result.path)!,key,iv)).toString());
 assert.equal(decoded.histories[0].pageIndex,3);assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,3);assert.equal(f.md5,result.md5);
});

test('手动上传拒绝冲突文件名或不可恢复的远端校验值',async()=>{
 const f=fixture();await assert.rejects(()=>new ReaderSyncRunner().upload({...options(f),timestamp:1}),/时间冲突/);
 f.changeMd5('invalid');await assert.rejects(()=>new ReaderSyncRunner().upload(options(f)),/校验值无效/);assert.equal(f.writes,0);
});

test('手动下载无远端快照时不改本地；远端变化时不提交',async()=>{
 const empty=fixture();empty.files.clear();empty.changeMd5('');const before=empty.values.get(historyKey);
 assert.equal(await new ReaderSyncRunner().download(options(empty)),false);assert.equal(empty.values.get(historyKey),before);
 const changed=fixture(),list=changed.remote.listFiles;let count=0;
 changed.remote.listFiles=async()=>{if(++count===2)changed.changeMd5();return list();};
 await assert.rejects(()=>new ReaderSyncRunner().download(options(changed)),/远端同步数据已变化/);
 assert.equal(JSON.parse(changed.values.get(historyKey)!).pageIndex,3);assert.equal(changed.writes,0);
});

test('有中断上传时手动下载不覆盖本地或写远端',async()=>{
 const f=fixture();recordComicPublish(f.storage,{scope:options(f).remoteScope,path:'/Breeze_v1/comic_2.bin',md5:'a'.repeat(32),previousMd5:f.md5,previousFiles:[...f.files.keys()]});
 await assert.rejects(()=>new ReaderSyncRunner().download(options(f)),/未完成的同步上传/);
 assert.equal(JSON.parse(f.values.get(historyKey)!).pageIndex,3);assert.equal(f.writes,0);
});
