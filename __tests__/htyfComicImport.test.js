import fs from 'node:fs/promises';
import {mobileTempRoot} from '../tests/mobileTempRoot';
import {posix as path} from 'node:path';
import {importHtyfStagedComic} from '../src/reader/htyfComicImport';
import {htyfDownloadAssetCandidates} from '../src/reader/htyfAssetPaths';
const mockData=new Map(),mockEvents=[];
jest.mock('@dr.pogodin/react-native-fs',()=>{const fs=require('node:fs/promises');return {stat:p=>fs.stat(p),exists:async p=>{try{await fs.access(p);return true;}catch{return false;}},mkdir:p=>fs.mkdir(p,{recursive:true}),copyFile:(a,b)=>fs.copyFile(a,b),moveFile:(a,b)=>fs.rename(a,b),unlink:p=>fs.rm(p,{recursive:true})};});
jest.mock('../src/storage/storage',()=>({breezeStorage:{getString:key=>mockData.get(key),set:(key,value)=>mockData.set(key,value),getAllKeys:()=>[...mockData.keys()]}}));
jest.mock('../src/plugin/quickCryptoBackend',()=>({quickCryptoBackend:{randomUUID:()=>'12345678-1234-1234-1234-123456789abc'}}));
jest.mock('../src/reader/htyfFolderShelfStore',()=>({createHtyfFolderShelfStore:()=>({saveDownloadedRecord:(record,before)=>{const key=`reader-download:v1:${JSON.stringify([record.source,record.comicId])}`;if((mockData.get(key)??null)!==before)throw Error('changed');mockData.set(key,JSON.stringify(record));}})}));
jest.mock('../src/reader/htyfOfflineLibrary',()=>({serialOffline:async(s,c,fn)=>{mockEvents.push(`lock ${s}:${c}`);return fn();}}));
jest.mock('../src/reader/htyfDownloadQueue',()=>({htyfDownloadQueue:{withComicDeletion:async(s,c,fn)=>{mockEvents.push(`queue ${s}:${c}`);return fn(async()=>{mockEvents.push('cancel');});}}}));

test('通过原生文件适配写入规范路径并提交离线记录',async()=>{
 mockData.clear();mockEvents.length=0;const root=await fs.mkdtemp(path.join(mobileTempRoot(),'breeze-htyf-import-'));
 try{const stage=path.join(root,'stage'),downloadRoot=path.join(root,'download');await fs.mkdir(path.join(stage,'chapter'),{recursive:true});await fs.writeFile(path.join(stage,'chapter','page.jpg'),'pixels');
 const image={archivePath:'chapter/page.jpg',originalPath:'remote/page.jpg',storageChapterId:'disk'},chapter={id:'logical',name:'第一话',order:1,groupTitle:'',requestId:null,storageId:'disk',extern:{}},snapshot={epId:'logical',epName:'第一话',epPages:'1',length:1,docs:[{id:'logical',originalName:'page.jpg',path:image.originalPath,fileServer:'',storageChapterId:'disk',extern:{}}]};
 const staged={directory:stage,dispose:async()=>{},plan:{source:'s',comicId:'c',title:'漫画',metadata:{description:'',cover:{},creator:{},titleMeta:[],metadata:[]},chapters:[{chapter,snapshot,images:[image]}]}};
 await importHtyfStagedComic({staged,downloadRoot,expectedRecord:null,jmDecoded:false});
 const file=htyfDownloadAssetCandidates({root:downloadRoot,from:'s',comicId:'c',chapterId:'logical',storageChapterId:'disk',path:image.originalPath,isCover:false})[0].path;
 expect(await fs.readFile(file,'utf8')).toBe('pixels');expect(JSON.parse(mockData.get('reader-download:v1:["s","c"]')).chapters[0].snapshot.epId).toBe('logical');expect(mockEvents).toEqual(['queue s:c','cancel','lock s:c']);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
