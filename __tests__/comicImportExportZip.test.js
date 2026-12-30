import fs from 'node:fs/promises';
import {mobileTempRoot} from '../tests/mobileTempRoot';
import {posix as path} from 'node:path';
import {execFileSync} from 'node:child_process';
import {stageComicImport} from '../src/reader/comicImportStage';
import {planComicImportWrites} from '../src/reader/comicImportWritePlan';
import {executeComicImport} from '../src/reader/comicImportExecute';
import {createComicImportTransactionIO} from '../src/reader/comicImportTransactionAdapter';
import {knownJmSource} from '../src/reader/imageRevision';
import {OfflineLibrary,offlineChapterSnapshot} from '../src/reader/offlineLibrary';
import {htyfComicDownloadDirectories,htyfDownloadAssetCandidates} from '../src/reader/htyfAssetPaths';

const fixtures=path.join(__dirname.split('\\').join('/'),'../tests/fixtures/comic-export');
async function listFiles(root,relative=''){
 const result=[];
 for(const item of await fs.readdir(path.join(root,relative),{withFileTypes:true})){
  const name=relative?`${relative}/${item.name}`:item.name;
  if(item.isDirectory())result.push(...await listFiles(root,name));else if(item.isFile())result.push(name);
 }
 return result;
}
async function importFixture(name){
 const root=await fs.mkdtemp(path.join(mobileTempRoot(),'breeze-export-zip-')),stageDir=path.join(root,'stage');
 const stage=await stageComicImport(path.join(fixtures,`${name}.zip`),{
  createTempDirectory:async()=>{await fs.mkdir(stageDir);return stageDir;},
  extract:async(zip,dir)=>{if(process.platform==='win32')execFileSync('tar.exe',['-xf',zip,'-C',dir]);else execFileSync('unzip',['-qq',zip,'-d',dir]);},listFiles,
  readText:file=>fs.readFile(file,'utf8'),removeTempDirectory:dir=>fs.rm(dir,{recursive:true}),
 });
 const data=new Map(),storage={getString:key=>data.get(key),set:(key,value)=>data.set(key,value)},jm=knownJmSource(storage,stage.plan.source);
 const identity={source:stage.plan.source,comicId:stage.plan.comicId},recordKey=`reader-download:v1:${JSON.stringify([identity.source,identity.comicId])}`;
 const downloadRoot=path.join(root,'download');
 const targets=htyfComicDownloadDirectories({root:downloadRoot,from:identity.source,comicId:identity.comicId});
 const planned=planComicImportWrites(stage.plan,{now:new Date('2026-01-01T00:00:00Z'),jmDecoded:jm,pathFor:item=>htyfDownloadAssetCandidates({root:downloadRoot,from:item.source,comicId:item.comicId,chapterId:item.chapterId,storageChapterId:item.storageChapterId,path:item.path,isCover:item.isCover,jmDecoded:item.jmDecoded})[0].path});
 const exists=async file=>{try{await fs.access(file);return true;}catch{return false;}},remove=file=>fs.rm(file,{recursive:true});
 const io=createComicImportTransactionIO({identity,targets,storage,files:{exists,move:(a,b)=>fs.rename(a,b),remove},commit:(after,before)=>{if((data.get(recordKey)??null)!==before)throw Error('changed');data.set(recordKey,after);}});
 await executeComicImport({stageDirectory:stage.directory,record:planned.record,copies:planned.copies,targets,token:'12345678-1234-1234-1234-123456789abc',expectedRecord:null,io,files:{createDirectory:p=>fs.mkdir(p),createParents:p=>fs.mkdir(path.dirname(p),{recursive:true}),copyFile:(a,b)=>fs.copyFile(a,b),remove}});
 return {root,stage,planned,record:new OfflineLibrary(storage).get(identity.source,identity.comicId)};
}

test('Breeze 格式 Stored ZIP：多章节按身份恢复，并将图片和 extern 封面写入离线记录',async()=>{
 const result=await importFixture('multi');
 try{
  expect(result.stage.plan.chapters.map(c=>[c.chapter.id,c.chapter.requestId,c.chapter.storageId,c.chapter.name])).toEqual([
   ['logical-b','request-b','disk-b','1.第二话'],['logical-a','request-a','disk-a','2.第一话'],
  ]);
  expect(result.record.chapters.map(c=>c.snapshot.docs.map(d=>d.path))).toEqual([['remote/b.png'],['remote/a1.png','remote/a2.png']]);
  expect(result.record.comicMetadata.cover.path).toBe('covers/book.png');
  expect(result.planned.copies.map(c=>c.archivePath)).toEqual(['cover.png','1.第二话/1.png','2.第一话/1.png','2.第一话/2.png']);
  for(const copy of result.planned.copies)expect(await fs.readFile(copy.targetPath)).toEqual(await fs.readFile(path.join(result.stage.directory,copy.archivePath)));
 }finally{await result.stage.dispose();await fs.rm(result.root,{recursive:true,force:true});}
});

test('Breeze 格式 JM ZIP：已解码页面按 JM 离线类型写入，读取时保留类型',async()=>{
 const result=await importFixture('jm');
 try{
  const chapter=result.record.chapters[0];
  expect(chapter).toMatchObject({chapter:{id:'123456',storageId:'jm-storage'},imageKind:'jm',jmDecoded:true,imageRevision:2});
  expect(offlineChapterSnapshot(chapter,result.record.source).docs[0]).toMatchObject({path:'media/123456/00001.jpg',offlineJmDecoded:true});
  const copy=result.planned.copies.find(c=>c.archivePath==='JM 第一话/1.png');
  expect(copy.targetPath).toContain('/jm-decoder-v2/');
  expect(await fs.readFile(copy.targetPath)).toEqual(await fs.readFile(path.join(result.stage.directory,copy.archivePath)));
 }finally{await result.stage.dispose();await fs.rm(result.root,{recursive:true,force:true});}
});
