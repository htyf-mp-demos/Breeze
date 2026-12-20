import {test} from 'node:test';
import assert from 'node:assert/strict';
import {downloadMissingChapters, downloadOfflineChapter, findDownloadedChapter, findDownloadedChapterForReading, offlineChapterIsJm, offlineChapterSnapshot, removeOfflineChapter, OfflineLibrary} from '../src/reader/offlineLibrary';
import {ReadImageService} from '../src/reader/readImageService';
import {pageImageRequest} from '../src/reader/pageImageRequest';
import {htyfDownloadAssetCandidates} from '../src/reader/htyfAssetPaths';

test('旧版内置 JM 下载与离线快照使用相同图片类型',()=>{
  const source='bf99008d-010b-4f17-ac7c-61a9b57dc3d9',chapter={id:'1',name:'一',order:1,groupTitle:'',extern:{}};
  const page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  const item={chapter,snapshot:{epId:'1',epName:'一',length:1,epPages:'1',docs:[page]},imageRevision:2};
  assert.equal(offlineChapterIsJm(item,source),true);
  assert.equal(offlineChapterSnapshot(item,source).docs[0].offlineJmDecoded,true);
  assert.equal(offlineChapterIsJm({...item,imageKind:'plain'},source),false);
  assert.equal(offlineChapterIsJm(item,'other'),false);
  const input={root:'/downloads',from:source,comicId:'c',chapterId:'1',path:'p.jpg',isCover:false};
  const legacyPath=htyfDownloadAssetCandidates(input)[0].path;
  const decodedPath=htyfDownloadAssetCandidates({...input,jmDecoded:offlineChapterIsJm(item,source)})[0].path;
  assert.equal(legacyPath,decodedPath);assert.ok(decodedPath.startsWith('/downloads/jm-decoder-v2/'));
});

test('在线入口优先匹配可用的下载章节，旧版 JM 不复用',()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);}});
  const chapter={id:'logical',requestId:'remote',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  const snapshot={epId:'logical',epName:'一',length:1,epPages:'1',docs:[page]};
  const record=library.saveChapter({source:'custom',comicId:'c',title:'',chapter,snapshot,jmDecoded:true});
  assert.equal(findDownloadedChapter(record,chapter,true),0);
  assert.equal(findDownloadedChapter(record,{...chapter,id:'changed'},true),0);
  assert.equal(findDownloadedChapter(record,{...chapter,id:'1',requestId:null},true),-1);
  assert.equal(findDownloadedChapter(record,{...chapter,id:'other',requestId:null},true),-1);
  assert.equal(findDownloadedChapter({...record,chapters:[{...record.chapters[0],imageRevision:1}]},chapter,true),-1);
  assert.equal(findDownloadedChapter(null,chapter,true),-1);
});

test('在线阅读入口只用在线逻辑 ID，匹配本地身份或排序号的第一项',()=>{
  const values=new Map<string,string>(),library=new OfflineLibrary({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}});
  const saved={id:'saved',requestId:'remote',name:'一',order:2,groupTitle:'',extern:{}};
  library.saveChapter({source:'s',comicId:'c',title:'',chapter:saved,snapshot:{epId:'saved',epName:'一',length:1,epPages:'1',docs:[{id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}});
  const record=library.get('s','c')!;
  assert.equal(findDownloadedChapterForReading(record,{...saved,id:'remote'}),0);
  assert.equal(findDownloadedChapterForReading(record,{...saved,id:'2'}),0);
  assert.equal(findDownloadedChapterForReading(record,{...saved,id:'other',requestId:'remote'}),-1);
});

test('重新下载时按逻辑或请求 ID 替换章节，共享存储 ID 的其他章节保留',()=>{
  const values=new Map<string,string>(),library=new OfflineLibrary({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}});
  const chapter=(id:string,requestId:string,order:number)=>({id,requestId,storageId:'shared',name:id,order,groupTitle:'',extern:{}});
  const save=(item:ReturnType<typeof chapter>)=>library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter:item,snapshot:{epId:item.id,epName:item.name,length:1,epPages:'1',docs:[{id:'p',path:item.id,originalName:'',fileServer:'',storageChapterId:'shared',extern:{}}]}});
  save(chapter('old','remote',1));save(chapter('other','different',2));
  save(chapter('new','remote',1));
  assert.deepEqual(library.get('s','c')!.chapters.map(item=>item.chapter.id),['new','other']);
  save(chapter('new','changed-remote',1));
  assert.deepEqual(library.get('s','c')!.chapters.map(item=>item.chapter.requestId),['changed-remote','different']);
});

test('查找和保存都选择列表中第一个身份匹配项',()=>{
  const values=new Map<string,string>(),library=new OfflineLibrary({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}});
  const chapter=(id:string,requestId:string,order:number)=>({id,requestId,name:id,order,groupTitle:'',extern:{}});
  const page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  const save=(item:ReturnType<typeof chapter>)=>library.saveChapter({source:'s',comicId:'c',title:'',chapter:item,snapshot:{epId:item.id,epName:item.name,length:1,epPages:'1',docs:[page]}});
  save(chapter('first','request-a',1));save(chapter('second','request-b',2));
  const incoming=chapter('second','request-a',1),before=library.get('s','c')!;
  assert.equal(findDownloadedChapter(before,incoming),0);
  save(incoming);
  assert.equal(library.get('s','c')!.chapters[0].chapter.requestId,'request-a');
  library.removeChapter('s','c','second');
  assert.equal(library.get('s','c')!.chapters.length,1);
  assert.equal(library.get('s','c')!.chapters[0].chapter.requestId,'request-b');
});

test('批量下载识别同一请求 ID 的旧章节并保留缺失文件的重试',async()=>{
  const values=new Map<string,string>(),library=new OfflineLibrary({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);}});
  const chapter={id:'old',requestId:'remote',name:'一',order:1,groupTitle:'',extern:{}};
  library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'old',epName:'一',length:1,epPages:'1',docs:[{id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}});
  const updated={...chapter,id:'new'},downloaded:string[]=[];
  await downloadMissingChapters({library,source:'s',comicId:'c',chapters:[updated],isAvailable:async()=>true,download:async item=>{downloaded.push(item.id);}});
  assert.equal(downloaded.length,0);
  await downloadMissingChapters({library,source:'s',comicId:'c',chapters:[updated],isAvailable:async()=>false,download:async item=>{downloaded.push(item.id);}});
  assert.deepEqual(downloaded,['new']);
});

test('损坏章节不影响其他下载，重下后恢复并保留有效章节',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);},getAllKeys:()=>[...data.keys()]});
  const chapters=[1,2].map(order=>({id:String(order),name:String(order),order,groupTitle:'',extern:{}}));
  const page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  for(const chapter of chapters)library.saveChapter({source:'s',comicId:'c',title:'测试',chapter,snapshot:{epId:chapter.id,epName:chapter.name,epPages:'1',length:1,docs:[page]}});
  const key=[...data.keys()][0],broken=JSON.parse(data.get(key)!);broken.chapters[1].snapshot.docs=[null];broken.chapters.unshift(null);data.set(key,JSON.stringify(broken));
  const original=data.get(key);assert.deepEqual(library.list()[0].chapters.map(item=>item.chapter.id),['1']);
  assert.equal(findDownloadedChapter(library.get('s','c'),chapters[1]),-1);assert.equal(data.get(key),original);
  const downloaded:string[]=[];await downloadMissingChapters({library,source:'s',comicId:'c',chapters,download:async chapter=>{downloaded.push(chapter.id);library.saveChapter({source:'s',comicId:'c',title:'测试',chapter,snapshot:{epId:chapter.id,epName:chapter.name,epPages:'1',length:1,docs:[page]}});}});
  assert.deepEqual(downloaded,['2']);assert.deepEqual(library.get('s','c')!.chapters.map(item=>item.chapter.id),['1','2']);
});

test('旧记录缺少可选字段时仍可读取，全部章节损坏时不列出',()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);},getAllKeys:()=>[...data.keys()]});
  const key='reader-download:v1:'+JSON.stringify(['s','c']);
  data.set(key,JSON.stringify({source:'s',comicId:'c',title:'',updatedAt:'2026',chapters:[{chapter:{id:'1',name:'一',order:1},snapshot:{epId:'1',docs:[{path:'p'}]}}]}));
  const item=library.get('s','c')!.chapters[0];assert.equal(item.chapter.groupTitle,'');assert.equal(item.snapshot.docs[0].storageChapterId,'');
  data.set(key,JSON.stringify({source:'s',comicId:'c',title:'',updatedAt:'2026',chapters:[{},null]}));assert.equal(library.get('s','c'),null);assert.deepEqual(library.list(),[]);
});

test('全部图片提交后记录章节，可重建离线资料；失败不标记完成',async()=>{
  const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);},getAllKeys:()=>[...data.keys()]};
  const library=new OfflineLibrary(storage);
  const chapter={id:'ep',name:'第一话',order:1,groupTitle:'',extern:{}};
  const snapshot={epId:'ep',epName:'第一话',length:2,epPages:'2',docs:[{id:'1',path:'1.jpg',originalName:'1',fileServer:'',storageChapterId:'s',extern:{}},{id:'2',path:'2.jpg',originalName:'2',fileServer:'',storageChapterId:'s',extern:{}}]};
  const input={library,source:'source',comicId:'comic',title:'漫画',chapter,snapshot};
  await assert.rejects(downloadOfflineChapter({...input,savePage:async page=>{if(page.id==='2')throw Error('disk');}}),/disk/);
  assert.equal(library.get('source','comic'),null);
  const saved:string[]=[],progress:number[]=[];
  await downloadOfflineChapter({...input,savePage:async page=>{saved.push(page.path);},onProgress:done=>progress.push(done)});
  assert.deepEqual(saved,['1.jpg','2.jpg']);assert.deepEqual(progress,[0,1,2]);
  assert.equal(new OfflineLibrary(storage).list()[0].chapters[0].snapshot.docs.length,2);
});

test('离线模式缺文件时不请求图源',async()=>{
  let calls=0;
  const images=new ReadImageService({pluginId:'source',plugin:{call:async()=>false,callImage:async()=>{calls++;return {bytes:Uint8Array.of(1),statusCode:200,responseBodyLength:1};}},store:{find:async()=>null,writeCache:async()=>'/cache'}});
  await assert.rejects(images.get({url:'https://example.test',path:'p',comicId:'c',chapterId:'1',offlineOnly:true}),/本地图片不存在/);
  assert.equal(calls,0);
});

test('下载缺图保留页序与标记，离线显示占位且不会反复补下',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);}});
  const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'url',storageChapterId:'',extern:{}};
  const snapshot={epId:'ep',epName:'一',length:2,epPages:'2',docs:[page,{...page,id:'q',path:'q'}]};
  const visited:string[]=[],progress:number[]=[];
  await downloadOfflineChapter({library,source:'s',comicId:'c',title:'',chapter,snapshot,savePage:async p=>{visited.push(p.path);if(p.path==='q')return 'skipped';},onProgress:done=>progress.push(done)});
  const item=library.get('s','c')!.chapters[0];assert.deepEqual(visited,['p','q']);assert.deepEqual(progress,[0,1,2]);assert.deepEqual(item.snapshot.docs.map(p=>p.extern.downloadSkipped===true),[false,true]);assert.deepEqual(snapshot.docs[1].extern,{});
  let checks=0;const {offlineChapterFilesAvailable}=await import('../src/reader/offlineLibrary');assert.equal(await offlineChapterFilesAvailable(item,async()=>{checks++;return true;}),true);assert.equal(checks,1);
  let calls=0;const images=new ReadImageService({pluginId:'s',plugin:{call:async()=>{calls++;return false;},callImage:async()=>{calls++;throw Error('网络不应调用');}},store:{find:async()=>{calls++;return null;},writeCache:async()=>''}});
  for(const p of item.snapshot.docs.slice(1))assert.equal(await images.get(pageImageRequest(p,'c','ep',true)),'404');assert.equal(calls,0);
  let reDownloads=0;assert.equal(await downloadMissingChapters({library,source:'s',comicId:'c',chapters:[chapter],isAvailable:chapter=>offlineChapterFilesAvailable(chapter,async()=>true),download:async()=>{reDownloads++;}}),0);assert.equal(reDownloads,0);
});

test('跳过的空路径不会在删除章节时触发路径删除',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);}});
  const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'ep',epName:'一',length:1,epPages:'1',docs:[{...page,extern:{downloadSkipped:true}}]}});
  let paths=0;await removeOfflineChapter({library,source:'s',comicId:'c',chapterId:'ep',pathFor:()=>{paths++;throw Error('不应生成路径');},removeFile:async()=>{}});assert.equal(paths,0);
});

test('新下载的章节包含空路径时不保存为完成，旧记录不被覆盖',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);}});
  const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'url',storageChapterId:'',extern:{}};
  library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'ep',epName:'一',length:1,epPages:'1',docs:[page]}});
  await assert.rejects(downloadOfflineChapter({library,source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'ep',epName:'一',length:1,epPages:'1',docs:[{...page,path:'  '}]},savePage:async()=>{throw Error('不应下载');}}),/non-empty path/);
  assert.equal(library.get('s','c')!.chapters[0].snapshot.docs[0].path,'p');
});

test('并发下载同名图片时只标记实际缺失的页',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:k=>data.get(k),set:(k,v)=>{data.set(k,v);}});
  const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'missing',path:'1.jpg',originalName:'',fileServer:'server-a',storageChapterId:'a',extern:{}};
  const snapshot={epId:'ep',epName:'一',length:2,epPages:'2',docs:[page,{...page,id:'present',fileServer:'server-b',storageChapterId:'b'}]};
  await downloadOfflineChapter({library,source:'s',comicId:'c',title:'',chapter,snapshot,concurrency:2,savePage:async p=>p.id==='missing'?'skipped':undefined});
  const item=library.get('s','c')!.chapters[0];
  assert.deepEqual(item.snapshot.docs.map(p=>p.extern.downloadSkipped===true),[true,false]);
  const checked:string[]=[];
  const {offlineChapterFilesAvailable}=await import('../src/reader/offlineLibrary');
  assert.equal(await offlineChapterFilesAvailable(item,async p=>{checked.push(p.id);return true;}),true);
  assert.deepEqual(checked,['present']);
});

test('下载中止后不提交章节完成记录',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}}),controller=new AbortController();
  const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}};
  const page={id:'p',path:'p.jpg',originalName:'p',fileServer:'',storageChapterId:'s',extern:{}};
  const snapshot={epId:'ep',epName:'一',length:1,epPages:'1',docs:[page]};
  await assert.rejects(downloadOfflineChapter({library,source:'x',comicId:'c',title:'',chapter,snapshot,signal:controller.signal,savePage:async()=>{controller.abort();}}),/取消/);
  assert.equal(library.get('x','c'),null);
});

test('取消发生在初始进度发布前或回调中时不启动图片下载',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}});
  const chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'url',storageChapterId:'',extern:{}};
  const snapshot={epId:'ep',epName:'一',length:1,epPages:'1',docs:[page]};
  let saves=0,updates=0;
  const before=new AbortController();before.abort();
  await assert.rejects(downloadOfflineChapter({library,source:'x',comicId:'c',title:'',chapter,snapshot,signal:before.signal,savePage:async()=>{saves++;},onProgress:()=>{updates++;}}),/取消/);
  assert.equal(updates,0);assert.equal(saves,0);
  const during=new AbortController();
  await assert.rejects(downloadOfflineChapter({library,source:'x',comicId:'c',title:'',chapter,snapshot,signal:during.signal,savePage:async()=>{saves++;},onProgress:()=>{updates++;during.abort();}}),/取消/);
  assert.equal(updates,1);assert.equal(saves,0);assert.equal(library.get('x','c'),null);
});


test('批量下载顺序执行，失败后保留已完成章节并从缺失章节继续',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}});
  const chapters=[1,2,3].map(order=>({id:String(order),name:String(order),order,groupTitle:'',extern:{}}));
  const page={id:'p',path:'p.jpg',originalName:'p',fileServer:'',storageChapterId:'s',extern:{}};
  const saved:string[]=[];
  const download=async(chapter:typeof chapters[number])=>{saved.push(chapter.id);if(chapter.id==='2'&&saved.filter(id=>id==='2').length===1)throw Error('network');library.saveChapter({source:'x',comicId:'c',title:'',chapter,snapshot:{epId:chapter.id,epName:chapter.name,length:1,epPages:'1',docs:[page]}});};
  const input={library,source:'x',comicId:'c',chapters,download};
  await assert.rejects(downloadMissingChapters(input),/network/);
  assert.deepEqual(library.get('x','c')?.chapters.map(item=>item.chapter.id),['1']);
  assert.equal(await downloadMissingChapters(input),2);
  assert.deepEqual(saved,['1','2','2','3']);
  assert.equal(await downloadMissingChapters(input),0);
});

test('批量下载取消后不开始后续章节',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}}),controller=new AbortController();
  const chapters=[1,2].map(order=>({id:String(order),name:String(order),order,groupTitle:'',extern:{}}));const attempted:string[]=[];
  await assert.rejects(downloadMissingChapters({library,source:'x',comicId:'c',chapters,signal:controller.signal,download:async chapter=>{attempted.push(chapter.id);controller.abort();}}),/取消/);
  assert.deepEqual(attempted,['1']);
});


test('删除章节时保留共享文件，删除最后章节后移出列表',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);},getAllKeys:()=>[...data.keys()]});
  const page=(path:string)=>({id:path,path,originalName:path,fileServer:'',storageChapterId:'shared',extern:{}});
  const chapter=(id:string,order:number)=>({id,name:id,order,groupTitle:'',extern:{}});
  const snapshot=(id:string,paths:string[])=>({epId:id,epName:id,length:paths.length,epPages:String(paths.length),docs:paths.map(page)});
  library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter:chapter('a',1),snapshot:snapshot('a',['shared','only-a'])});
  library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter:chapter('b',2),snapshot:snapshot('b',['shared','only-b'])});
  const removed:string[]=[],base={library,source:'s',comicId:'c',pathFor:(item:ReturnType<typeof page>)=>item.path,coverPath:()=> 'cover',removeFile:async(path:string)=>{removed.push(path);}};
  await removeOfflineChapter({...base,chapterId:'a'});
  assert.deepEqual(removed,['only-a']);assert.deepEqual(library.get('s','c')?.chapters.map(item=>item.chapter.id),['b']);
  await removeOfflineChapter({...base,chapterId:'b'});
  assert.deepEqual(removed,['only-a','shared','only-b','cover']);assert.equal(library.get('s','c'),null);assert.deepEqual(library.list(),[]);
});

test('文件清理失败时章节索引已删除，不保留不可用的离线章节',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}});
  const chapter={id:'a',name:'a',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'p',fileServer:'',storageChapterId:'',extern:{}};
  library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'a',epName:'a',length:1,epPages:'1',docs:[page]}});
  await assert.rejects(removeOfflineChapter({library,source:'s',comicId:'c',chapterId:'a',pathFor:item=>item.path,removeFile:async()=>{throw Error('disk');}}),/记录已删除/);
  assert.equal(library.get('s','c'),null);
});

test('删除非最后章节时保留与页面共用路径的封面',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}});
  const page={id:'p',path:'cover',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  for(const id of ['a','b'])library.saveChapter({source:'s',comicId:'c',title:'',chapter:{id,name:id,order:id==='a'?1:2,groupTitle:'',extern:{}},snapshot:{epId:id,epName:id,length:1,epPages:'1',docs:[id==='a'?page:{...page,path:'other'}]}});
  const removed:string[]=[];
  await removeOfflineChapter({library,source:'s',comicId:'c',chapterId:'a',pathFor:item=>item.path,coverPath:()=> 'cover',removeFile:async path=>{removed.push(path);}});
  assert.deepEqual(removed,[]);assert.equal(library.get('s','c')?.chapters.length,1);
});

test('删除最后一章时调用整本清理，且清理失败后不恢复已删索引',async()=>{
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}});
  const chapter={id:'a',name:'a',order:1,groupTitle:'',extern:{}};
  library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'a',epName:'a',length:1,epPages:'1',docs:[{id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}}]}});
  let called=false;
  await assert.rejects(removeOfflineChapter({library,source:'s',comicId:'c',chapterId:'a',pathFor:()=>{throw Error('不应逐页删除');},removeFile:async()=>{throw Error('不应逐页删除');},removeWhole:async record=>{called=true;assert.equal(record.chapters.length,1);throw Error('目录删除失败');}}),/目录删除失败/);
  assert.equal(called,true);assert.equal(library.get('s','c'),null);
});

test('旧 JM 下载标记需刷新，批量下载不会将其视为完成',async()=>{
  const {needsImageRefresh,JM_SOURCE_ID}=await import('../src/reader/imageRevision');
  const values=new Map<string,string>(),storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
  const library=new OfflineLibrary(storage),chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  const snapshot={epId:'ep',epName:'一',length:1,epPages:'1',docs:[page]};
  library.saveChapter({source:JM_SOURCE_ID,comicId:'c',title:'',chapter,snapshot});
  const key=[...values.keys()][0],raw=JSON.parse(values.get(key)!);delete raw.chapters[0].imageRevision;values.set(key,JSON.stringify(raw));
  assert.equal(needsImageRefresh(JM_SOURCE_ID,library.get(JM_SOURCE_ID,'c')?.chapters[0].imageRevision),true);
  let count=0;await downloadMissingChapters({library,source:JM_SOURCE_ID,comicId:'c',chapters:[chapter],download:async()=>{count++;library.saveChapter({source:JM_SOURCE_ID,comicId:'c',title:'',chapter,snapshot});}});
  assert.equal(count,1);assert.equal(needsImageRefresh(JM_SOURCE_ID,library.get(JM_SOURCE_ID,'c')?.chapters[0].imageRevision),false);
  assert.equal(needsImageRefresh('other',undefined),false);
});

test('识别自定义 JM 图源后旧下载需重新下载，新记录保留离线路径类型',async()=>{
  const {knownJmSource,rememberJmSource,needsImageRefresh}=await import('../src/reader/imageRevision');
  const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
  const library=new OfflineLibrary(storage),chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  const input={source:'custom',comicId:'c',title:'',chapter,snapshot:{epId:'ep',epName:'一',length:1,epPages:'1',docs:[page]}};
  library.saveChapter(input);rememberJmSource(storage,'custom');assert.equal(knownJmSource(storage,'custom'),true);
  const old=library.get('custom','c')!.chapters[0];assert.equal(needsImageRefresh('custom',old.imageRevision,true,old.jmDecoded),true);
  let count=0;await downloadMissingChapters({library,source:'custom',comicId:'c',chapters:[chapter],isJm:true,download:async()=>{count++;library.saveChapter({...input,jmDecoded:true});}});
  const updated=library.get('custom','c')!.chapters[0];assert.equal(count,1);assert.equal(updated.jmDecoded,true);assert.equal(needsImageRefresh('custom',updated.imageRevision,true,updated.jmDecoded),false);
  assert.equal(await downloadMissingChapters({library,source:'custom',comicId:'c',chapters:[chapter],isJm:true,download:async()=>{throw Error('重复下载');}}),0);
});

test('同一图源的不同下载章节按各自类型离线读取和清理',async()=>{
  const {needsImageRefresh}=await import('../src/reader/imageRevision');
  const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}});
  const page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
  const make=(id:string,jmDecoded:boolean)=>({source:'custom',comicId:'c',title:'',chapter:{id,name:id,order:1,groupTitle:'',extern:{}},snapshot:{epId:id,epName:id,length:1,epPages:'1',docs:[page]},jmDecoded});
  library.saveChapter(make('old',true));library.saveChapter(make('new',false));
  const chapters=library.get('custom','c')!.chapters;
  assert.deepEqual(chapters.map(item=>item.imageKind),['jm','plain']);
  assert.ok(chapters.every(item=>!needsImageRefresh('custom',item.imageRevision,true,item.jmDecoded,item.imageKind)));
  let calls=0;const seen:boolean[]=[];
  const removed:boolean[]=[];
  const images=new ReadImageService({pluginId:'custom',plugin:{call:async()=>{calls++;return true;},callImage:async()=>{throw Error('离线请求网络');}},store:{find:async identity=>{seen.push(identity.jmDecoded===true);return {path:identity.jmDecoded?'/jm':'/plain'};},writeCache:async()=>'',removeCache:async identity=>{removed.push(identity.jmDecoded===true);return true;}}});
  for(const item of chapters){const snapshot=offlineChapterSnapshot(item,'custom');const request=pageImageRequest(snapshot.docs[0],'c',snapshot.epId,true);assert.equal(await images.get(request),item.imageKind==='jm'?'/jm':'/plain');await images.removeCorruptCache(request,'/cache');}
  assert.deepEqual(seen,[true,false]);assert.deepEqual(removed,[true,false]);assert.equal(calls,0);
  const old={...chapters[0],imageKind:undefined};assert.equal(offlineChapterSnapshot(old,'custom').docs[0].offlineJmDecoded,true);
  const legacy={...chapters[1],imageKind:undefined,jmDecoded:undefined};assert.equal(needsImageRefresh('custom',legacy.imageRevision,true,legacy.jmDecoded,legacy.imageKind),true);
});

test('批量下载会补齐缺失离线文件，不重复完整章节',async()=>{
 const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}});
 const chapters=[1,2].map(order=>({id:String(order),name:String(order),order,groupTitle:'',extern:{}}));
 const page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
 for(const chapter of chapters)library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot:{epId:chapter.id,epName:chapter.name,length:1,epPages:'1',docs:[page]}});
 const downloaded:string[]=[];const result=await downloadMissingChapters({library,source:'s',comicId:'c',chapters,isAvailable:async item=>item.chapter.id==='1',download:async chapter=>{downloaded.push(chapter.id);}});
 assert.equal(result,1);assert.deepEqual(downloaded,['2']);
});
test('离线完整性检查拒绝空记录并逐页验证',async()=>{
 const {offlineChapterFilesAvailable}=await import('../src/reader/offlineLibrary');
 const chapter={id:'a',name:'a',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
 const item={chapter,snapshot:{epId:'a',epName:'a',length:2,epPages:'2',docs:[page,{...page,id:'q',path:'q'}]}};
 const visited:string[]=[];assert.equal(await offlineChapterFilesAvailable(item,async p=>{visited.push(p.path);return p.path==='p';}),false);assert.deepEqual(visited,['p','q']);
 assert.equal(await offlineChapterFilesAvailable({...item,snapshot:{...item.snapshot,docs:[]}},async()=>true),false);
 assert.equal(await offlineChapterFilesAvailable(item,async()=>true),true);
});

test('离线完整性扫描中取消不会继续扫描或开始下载',async()=>{
 const {offlineChapterFilesAvailable}=await import('../src/reader/offlineLibrary');const abort=new AbortController();
 const data=new Map<string,string>(),library=new OfflineLibrary({getString:key=>data.get(key),set:(key,value)=>{data.set(key,value);}});
 const chapter={id:'a',name:'a',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
 library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'a',epName:'a',length:2,epPages:'2',docs:[page,{...page,path:'q'}]}});
 let scanned=0,downloads=0;await assert.rejects(downloadMissingChapters({library,source:'s',comicId:'c',chapters:[chapter],signal:abort.signal,isAvailable:item=>offlineChapterFilesAvailable(item,async()=>{scanned++;abort.abort();return true;},abort.signal),download:async()=>{downloads++;}}),/取消/);
 assert.equal(scanned,1);assert.equal(downloads,0);
});

test('完整章节文件丢失后重新批量下载可补回且再次跳过',async()=>{
 const {offlineChapterFilesAvailable}=await import('../src/reader/offlineLibrary');
 const {AssetFiles}=await import('../src/storage/assetFiles');
 const values=new Map<string,string>(),files=new Map<string,Uint8Array>();
 const library=new OfflineLibrary({getString:k=>values.get(k),set:(k,v)=>{values.set(k,v);}});
 const fs={size:async(p:string)=>files.get(p)?.length??null,read:async(p:string)=>files.get(p)!,mkdir:async()=>{},write:async(p:string,b:Uint8Array)=>{files.set(p,b);},move:async(a:string,b:string)=>{files.set(b,files.get(a)!);files.delete(a);},remove:async(p:string)=>{files.delete(p);}};
 const assets=new AssetFiles(fs),chapter={id:'a',name:'a',order:1,groupTitle:'',extern:{}},page={id:'p',path:'p',originalName:'',fileServer:'',storageChapterId:'',extern:{}};
 const snapshot={epId:'a',epName:'a',length:1,epPages:'1',docs:[page]};library.saveChapter({source:'s',comicId:'c',title:'',chapter,snapshot});
 const options={library,source:'s',comicId:'c',chapters:[chapter],isAvailable:(item:Parameters<typeof offlineChapterFilesAvailable>[0])=>offlineChapterFilesAvailable(item,async p=>!!await assets.findDownload([{path:`/download/${p.path}`,location:'canonicalDownload'}])),download:async()=>downloadOfflineChapter({library,source:'s',comicId:'c',title:'',chapter,snapshot,savePage:async p=>{await assets.write(`/download/${p.path}`,Uint8Array.of(7));}}).then(()=>{})};
 assert.equal(await downloadMissingChapters(options),1);assert.deepEqual([...files.get('/download/p')!],[7]);assert.equal(await downloadMissingChapters(options),0);
});

test('取消清理只删除本次创建且没有已保存章节引用的图片',async()=>{
  const {cleanupCanceledChapterFiles}=await import('../src/reader/offlineLibrary');
  const storage=new Map<string,string>(),library=new OfflineLibrary({getString:key=>storage.get(key),set:(key,value)=>{storage.set(key,value);}});
  const chapter={id:'saved',name:'已保存',order:1,groupTitle:'',extern:{}};
  const page=(path:string)=>({id:path,path,originalName:'',fileServer:'url',storageChapterId:'',extern:{}});
  library.saveChapter({source:'s',comicId:'c',title:'漫画',chapter,snapshot:{epId:'saved',epName:'已保存',epPages:'2',length:2,docs:[page('shared'),page('repaired')]}});
  const removed:string[]=[];
  const failed=await cleanupCanceledChapterFiles({created:new Set(['partial','shared','repaired','failed']),record:library.get('s','c'),pathFor:p=>p.path,removeFile:async path=>{if(path==='failed')throw Error('磁盘故障');removed.push(path);}});
  assert.deepEqual(removed,['partial']);assert.deepEqual(failed,['failed']);
  assert.deepEqual(library.get('s','c')?.chapters.map(item=>item.chapter.id),['saved']);
});

test('取消发生在不可中断写入期间时，写入完成后再清理',async()=>{
  const {AssetFiles}=await import('../src/storage/assetFiles');
  const {cleanupCanceledChapterFiles}=await import('../src/reader/offlineLibrary');
  const files=new Map<string,Uint8Array>();let finishWrite:()=>void=()=>{};let started:()=>void=()=>{};
  const writing=new Promise<void>(resolve=>{started=resolve;}),gate=new Promise<void>(resolve=>{finishWrite=resolve;});
  const store=new AssetFiles({size:async p=>files.has(p)?files.get(p)!.length:null,read:async p=>files.get(p)!,mkdir:async()=>{},write:async(p,b)=>{started();await gate;files.set(p,b);},move:async(a,b)=>{files.set(b,files.get(a)!);files.delete(a);},remove:async p=>{files.delete(p);}});
  const abort=new AbortController(),created=new Set<string>();
  const work=(async()=>{try{const path='/root/page';if(await store.write(path,Uint8Array.of(1)))created.add(path);if(abort.signal.aborted)throw Error('取消');}catch(error){if(abort.signal.aborted)await cleanupCanceledChapterFiles({created,record:null,pathFor:p=>p.path,removeFile:path=>store.remove(path)});throw error;}})();
  await writing;abort.abort();finishWrite();await assert.rejects(work,/取消/);assert.equal(files.size,0);
});

test('并发下载限制活动数，乱序完成仍按原始页序提交',async()=>{
 const values=new Map<string,string>(),library=new OfflineLibrary({getString:k=>values.get(k),set:(k,v)=>{values.set(k,v);}}),chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}};
 const docs=Array.from({length:4},(_,i)=>({id:String(i),path:String(i),originalName:'',fileServer:'url',storageChapterId:'',extern:{}}));
 const pending=new Map<string,()=>void>(),started:string[]=[],progress:number[]=[];
 const task=downloadOfflineChapter({library,source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'ep',epName:'一',length:4,epPages:'4',docs},concurrency:2,savePage:async page=>{started.push(page.id);await new Promise<void>(resolve=>pending.set(page.id,resolve));},onProgress:value=>progress.push(value)});
 await new Promise(resolve=>setTimeout(resolve,0));assert.deepEqual(started,['0','1']);assert.deepEqual(progress,[0]);pending.get('1')!();await new Promise(resolve=>setTimeout(resolve,0));assert.deepEqual(started,['0','1','2']);pending.get('2')!();await new Promise(resolve=>setTimeout(resolve,0));pending.get('3')!();pending.get('0')!();
 await task;assert.deepEqual(progress,[0,1,2,3,4]);assert.deepEqual(library.get('s','c')!.chapters[0].snapshot.docs.map(page=>page.id),['0','1','2','3']);
});

test('并发任务失败后不再派发图片，并等待已开始的写入结束再返回',async()=>{
 const values=new Map<string,string>(),library=new OfflineLibrary({getString:k=>values.get(k),set:(k,v)=>{values.set(k,v);}}),chapter={id:'ep',name:'一',order:1,groupTitle:'',extern:{}};
 const docs=Array.from({length:3},(_,i)=>({id:String(i),path:String(i),originalName:'',fileServer:'url',storageChapterId:'',extern:{}}));let release!:()=>void,failed!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;}),start=new Promise<void>(resolve=>{failed=resolve;});const seen:string[]=[];let settled=false;
 const task=downloadOfflineChapter({library,source:'s',comicId:'c',title:'',chapter,snapshot:{epId:'ep',epName:'一',length:3,epPages:'3',docs},concurrency:2,savePage:async page=>{seen.push(page.id);if(page.id==='0'){await start;throw Error('disk');}failed();await gate;}});
 const outcome=task.then(()=>{settled=true;},()=>{settled=true;});await new Promise(resolve=>setTimeout(resolve,0));assert.equal(settled,false);assert.deepEqual(seen,['0','1']);release();await outcome;await assert.rejects(task,/disk/);assert.equal(library.get('s','c'),null);
});
