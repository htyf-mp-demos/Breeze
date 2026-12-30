import fs from 'node:fs/promises';
import {mobileTempRoot} from '../tests/mobileTempRoot';
import {posix as path} from 'node:path';
import {createComicImportTransactionIO,comicImportJournalKey,pendingComicImports} from '../src/reader/comicImportTransactionAdapter';
import {commitComicImport,recoverComicImport} from '../src/reader/comicImportTransaction';

test('真实目录替换后提交索引，清理中断可通过持久检查点恢复',async()=>{
 const root=await fs.mkdtemp(path.join(mobileTempRoot(),'breeze-import-'));
 try{
  const identity={source:'s',comicId:'c'},target=path.join(root,'f_1'),token='12345678-1234-1234-1234-123456789abc',incoming=`${target}.import-${token}.incoming`,backup=`${target}.import-${token}.backup`;
  await fs.mkdir(target);await fs.mkdir(incoming);await fs.writeFile(path.join(target,'page'),'old');await fs.writeFile(path.join(incoming,'page'),'new');
  const recordKey=`reader-download:v1:${JSON.stringify(['s','c'])}`,data=new Map([[recordKey,'old']]),storage={getString:key=>data.get(key),set:(key,value)=>data.set(key,value)};
  const exists=async p=>{try{await fs.access(p);return true;}catch{return false;}},move=(a,b)=>fs.rename(a,b);let interrupt=true;
  const files={exists,move,remove:async p=>{if(interrupt&&p===backup){interrupt=false;throw Error('interrupted');}await fs.rm(p,{recursive:true});}};
  const after=JSON.stringify({...identity,chapters:[1]}),record={...identity,before:'old',after,directories:[{target,incoming,backup,existed:true}]};
  const make=()=>createComicImportTransactionIO({identity,targets:[target],storage,files,commit:(value,before)=>{if(data.get(recordKey)!==before)throw Error('changed');data.set(recordKey,value);}});
  await expect(commitComicImport(make(),record)).rejects.toThrow('interrupted');expect(data.get(recordKey)).toBe(after);expect(await fs.readFile(path.join(target,'page'),'utf8')).toBe('new');
  expect(await recoverComicImport(make())).toBe('committed');expect(await exists(backup)).toBe(false);expect(data.get(comicImportJournalKey(identity))).toBe('');
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('拒绝损坏或越界的持久检查点',async()=>{const identity={source:'s',comicId:'c'},data=new Map(),storage={getString:k=>data.get(k),set:(k,v)=>data.set(k,v)},files={exists:async()=>false,move:async()=>{},remove:async()=>{}};const io=createComicImportTransactionIO({identity,targets:['/download/f_1'],storage,files,commit:()=>{}});data.set(comicImportJournalKey(identity),'{');await expect(io.readJournal()).rejects.toThrow('损坏');data.set(comicImportJournalKey(identity),JSON.stringify({...identity,before:null,after:JSON.stringify(identity),directories:[{target:'/elsewhere',incoming:'/elsewhere/a',backup:'/elsewhere/b',existed:false}]}));await expect(recoverComicImport(io)).rejects.toThrow('目录无效');});
test('只列出有效且尚未清除的导入检查点，损坏键必须报错',()=>{const id={source:'s',comicId:'c'},data=new Map([[comicImportJournalKey(id),'{}'],[comicImportJournalKey({source:'s',comicId:'empty'}),''],['other','x']]),storage={getString:key=>data.get(key),set:(key,value)=>data.set(key,value),getAllKeys:()=>[...data.keys()]};expect(pendingComicImports(storage)).toEqual([id]);data.set('reader:comic-import:v1:broken','{}');expect(()=>pendingComicImports(storage)).toThrow('键损坏');});
