/** 替换目录前持久化的检查点；调用方须持有同一漫画的下载锁。 */
export interface ImportDirectorySwap {target:string;incoming:string;backup:string;existed:boolean}
export interface ImportTransactionRecord {source:string;comicId:string;before:string|null;after:string;directories:ImportDirectorySwap[]}
export interface ImportTransactionIO {
 readJournal():Promise<ImportTransactionRecord|null>;
 writeJournal(record:ImportTransactionRecord|null):Promise<void>;
 readRecord(source:string,comicId:string):Promise<string|null>;
 commitRecord(record:ImportTransactionRecord):Promise<void>;
 exists(path:string):Promise<boolean>;
 move(from:string,to:string):Promise<void>;
 remove(path:string):Promise<void>;
}
function validate(record:ImportTransactionRecord){
 if(typeof record.source!=='string'||!record.source.trim()||typeof record.comicId!=='string'||!record.comicId.trim()||typeof record.after!=='string'||!record.after||(record.before!==null&&typeof record.before!=='string')||record.before===record.after||!Array.isArray(record.directories)||!record.directories.length||record.directories.some(item=>!item||typeof item.target!=='string'||typeof item.incoming!=='string'||typeof item.backup!=='string'||typeof item.existed!=='boolean'))throw new Error('导入事务无效');
 const paths=record.directories.flatMap(item=>[item.target,item.incoming,item.backup]);
 if(paths.some(path=>!path.startsWith('/')||path.slice(1).split('/').some(part=>part==='..'||part==='.'||part===''))||new Set(paths).size!==paths.length||paths.some((path,index)=>paths.some((other,i)=>i!==index&&other.startsWith(`${path}/`))))throw new Error('导入事务路径无效');
 const parent=(path:string)=>path.slice(0,path.lastIndexOf('/'));
 if(record.directories.some(item=>parent(item.target)!==parent(item.incoming)||parent(item.target)!==parent(item.backup)))throw new Error('导入事务目录必须位于同一父目录');
}
/** 重启恢复：索引未提交则恢复旧目录；已提交则保留新目录并清理备份。 */
export async function recoverComicImport(io:ImportTransactionIO):Promise<'none'|'rolledBack'|'committed'>{
 const record=await io.readJournal();if(!record)return 'none';validate(record);
 const current=await io.readRecord(record.source,record.comicId);
 if(current!==record.before&&current!==record.after)throw new Error('导入期间下载记录发生变化，无法自动恢复');
 if(current===record.after){
  for(const item of record.directories){if(!await io.exists(item.target))throw new Error('已提交的导入目录缺失');if(await io.exists(item.backup))await io.remove(item.backup);if(await io.exists(item.incoming))await io.remove(item.incoming);}
  await io.writeJournal(null);return 'committed';
 }
 for(const item of [...record.directories].reverse()){
  const backup=await io.exists(item.backup),target=await io.exists(item.target);
  if(backup){if(target)await io.remove(item.target);await io.move(item.backup,item.target);}
  else if(!item.existed&&target)await io.remove(item.target);
  else if(item.existed&&!target)throw new Error('原下载目录和备份均不存在');
  if(await io.exists(item.incoming))await io.remove(item.incoming);
 }
 await io.writeJournal(null);return 'rolledBack';
}
/** 在创建新目录前记录检查点，允许复制过程中断后恢复。 */
export async function prepareComicImport(io:ImportTransactionIO,record:ImportTransactionRecord):Promise<void>{
 validate(record);if(await io.readJournal())throw new Error('存在未恢复的导入事务');
 if(await io.readRecord(record.source,record.comicId)!==record.before)throw new Error('下载记录已变化');
 for(const item of record.directories){if(await io.exists(item.incoming)||await io.exists(item.backup))throw new Error('导入暂存或备份目录已存在');if(await io.exists(item.target)!==item.existed)throw new Error('下载目录已变化');}
 await io.writeJournal(record);
}
/** 新目录须完整准备且与目标位于同一文件系统，索引更新须是带预期值的原子提交。 */
export async function commitComicImport(io:ImportTransactionIO,record:ImportTransactionRecord,prepared=false):Promise<void>{
 validate(record);const existing=await io.readJournal();if(prepared?JSON.stringify(existing)!==JSON.stringify(record):!!existing)throw new Error('存在未恢复或已变化的导入事务');
 if(await io.readRecord(record.source,record.comicId)!==record.before)throw new Error('下载记录已变化');
 for(const item of record.directories){if(!await io.exists(item.incoming))throw new Error('导入暂存目录不存在');if(await io.exists(item.backup))throw new Error('导入备份目录已存在');if(await io.exists(item.target)!==item.existed)throw new Error('下载目录已变化');}
 if(!prepared)await io.writeJournal(record);
 try{
  for(const item of record.directories){if(item.existed)await io.move(item.target,item.backup);await io.move(item.incoming,item.target);}
  await io.commitRecord(record);
  if(await io.readRecord(record.source,record.comicId)!==record.after)throw new Error('导入记录未提交');
 }catch(error){let result:'none'|'rolledBack'|'committed'='none';try{result=await recoverComicImport(io);}catch{/* 保留检查点以便重试恢复。 */}if(result==='committed')return;throw error;}
 await recoverComicImport(io);
}
