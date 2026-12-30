import fs from 'node:fs/promises';
import {mobileTempRoot} from '../tests/mobileTempRoot';
import {posix as path} from 'node:path';
import {executeComicImport} from '../src/reader/comicImportExecute';
import {createComicImportTransactionIO} from '../src/reader/comicImportTransactionAdapter';
import {recoverComicImport} from '../src/reader/comicImportTransaction';

async function setup(){
 const root=await fs.mkdtemp(path.join(mobileTempRoot(),'breeze-import-execute-')),stage=path.join(root,'stage'),target=path.join(root,'download','f_1','f_2'),identity={source:'s',comicId:'c'},record={...identity,title:'漫画',chapters:[{id:'1'}]},recordKey=`reader-download:v1:${JSON.stringify(['s','c'])}`;
 await fs.mkdir(path.join(stage,'章节'),{recursive:true});await fs.writeFile(path.join(stage,'章节','1.jpg'),'new');await fs.mkdir(path.join(target,'f_3'),{recursive:true});await fs.writeFile(path.join(target,'f_3','f_4'),'old');
 const data=new Map([[recordKey,'old']]),storage={getString:k=>data.get(k),set:(k,v)=>data.set(k,v)};
 const exists=async p=>{try{await fs.access(p);return true;}catch{return false;}},remove=p=>fs.rm(p,{recursive:true});
 const io=createComicImportTransactionIO({identity,targets:[target],storage,files:{exists,move:(a,b)=>fs.rename(a,b),remove},commit:(after,before)=>{if(data.get(recordKey)!==before)throw Error('changed');data.set(recordKey,after);}});
 const files={createDirectory:p=>fs.mkdir(p),createParents:p=>fs.mkdir(path.dirname(p),{recursive:true}),copyFile:(a,b)=>fs.copyFile(a,b),remove};
 return {root,target,data,recordKey,options:{stageDirectory:stage,record,copies:[{archivePath:'章节/1.jpg',targetPath:`${target}/f_3/f_4`}],targets:[target],token:'12345678-1234-1234-1234-123456789abc',expectedRecord:'old',io,files}};
}
test('先复制暂存图片，再替换漫画目录并提交离线记录',async()=>{const test=await setup();try{await executeComicImport(test.options);expect(await fs.readFile(`${test.target}/f_3/f_4`,'utf8')).toBe('new');expect(JSON.parse(test.data.get(test.recordKey))).toMatchObject({source:'s',comicId:'c'});}finally{await fs.rm(test.root,{recursive:true,force:true});}});
test('复制失败时保留原漫画并清理本次临时目录',async()=>{const test=await setup();try{test.options.files.copyFile=async()=>{throw Error('copy failed');};await expect(executeComicImport(test.options)).rejects.toThrow('copy failed');expect(await fs.readFile(`${test.target}/f_3/f_4`,'utf8')).toBe('old');expect(test.data.get(test.recordKey)).toBe('old');expect((await fs.readdir(path.dirname(test.target))).some(x=>x.includes('.import-'))).toBe(false);}finally{await fs.rm(test.root,{recursive:true,force:true});}});
test('拒绝导入目标逃出规范目录',async()=>{const test=await setup();try{test.options.copies[0].targetPath=`${test.root}/other/f_3/f_4`;await expect(executeComicImport(test.options)).rejects.toThrow('路径无效');expect(await fs.readFile(`${test.target}/f_3/f_4`,'utf8')).toBe('old');}finally{await fs.rm(test.root,{recursive:true,force:true});}});
test('复制前已写入检查点，清理中断后可重启恢复旧下载',async()=>{const test=await setup();try{const {io,files}=test.options,remove=io.remove;files.copyFile=async()=>{expect(await io.readJournal()).not.toBeNull();throw Error('copy interrupted');};io.remove=async()=>{throw Error('cleanup interrupted');};await expect(executeComicImport(test.options)).rejects.toThrow('copy interrupted');expect(await io.readJournal()).not.toBeNull();io.remove=remove;expect(await recoverComicImport(io)).toBe('rolledBack');expect(await fs.readFile(`${test.target}/f_3/f_4`,'utf8')).toBe('old');expect((await fs.readdir(path.dirname(test.target))).some(x=>x.includes('.import-'))).toBe(false);}finally{await fs.rm(test.root,{recursive:true,force:true});}});
