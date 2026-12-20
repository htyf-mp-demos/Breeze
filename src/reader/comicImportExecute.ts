import {commitComicImport,prepareComicImport,recoverComicImport,type ImportDirectorySwap,type ImportTransactionIO} from './comicImportTransaction';
import type {ImportCopy} from './comicImportWritePlan';
import type {OfflineComic} from './offlineLibrary';

interface ImportFiles {
 /** 必须在路径已存在时失败；父级目录可预先创建。 */
 createDirectory(path:string):Promise<void>;
 createParents(path:string):Promise<void>;
 copyFile(source:string,target:string):Promise<void>;
 remove(path:string):Promise<void>;
}

/** 调用方须持有该漫画的下载锁，且仅在用户同意覆盖当前记录后调用。 */
export async function executeComicImport(options:{stageDirectory:string;record:OfflineComic;copies:readonly ImportCopy[];targets:readonly string[];token:string;expectedRecord:string|null;io:ImportTransactionIO;files:ImportFiles}):Promise<void>{
 const {record,copies,targets,token,io,files}=options;
 if(!options.stageDirectory.startsWith('/')||options.stageDirectory.includes('\\')||options.stageDirectory.includes('\0')||options.stageDirectory.slice(1).split('/').some(part=>!part||part==='..'||part==='.')||!targets.length||new Set(targets).size!==targets.length||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(token))throw new Error('导入暂存参数无效');
 if(await io.readJournal())throw new Error('存在未恢复的导入事务');
 if(await io.readRecord(record.source,record.comicId)!==options.expectedRecord)throw new Error('下载记录已变化');
 const directories:ImportDirectorySwap[]=[];
 for(const target of targets){if(!target.startsWith('/')||target.split('/').some((part,index)=>index>0&&(!part||part==='.'||part==='..')))throw new Error('下载目录无效');const incoming=`${target}.import-${token}.incoming`,backup=`${target}.import-${token}.backup`;if(await io.exists(incoming)||await io.exists(backup))throw new Error('导入临时目录已存在');directories.push({target,incoming,backup,existed:await io.exists(target)});}
 const mapped=copies.map(copy=>{
  if(!copy.archivePath||copy.archivePath.startsWith('/')||copy.archivePath.includes('\\')||copy.archivePath.includes('\0')||copy.archivePath.split('/').some(part=>!part||part==='.'||part==='..'))throw new Error('导入图片路径无效');
  const directory=directories.find(item=>copy.targetPath.startsWith(`${item.target}/`));
  const relative=directory?copy.targetPath.slice(directory.target.length+1):'';
  if(!directory||!/^f_\d+\/f_\d+$/.test(relative))throw new Error('导入目标图片路径无效');
  return {source:`${options.stageDirectory}/${copy.archivePath}`,target:`${directory.incoming}/${relative}`};
 });
 if(!mapped.length||new Set(mapped.map(item=>item.target)).size!==mapped.length)throw new Error('导入图片清单无效');
 const transaction={source:record.source,comicId:record.comicId,before:options.expectedRecord,after:JSON.stringify(record),directories};
 try{
  await prepareComicImport(io,transaction);
  for(const item of directories){await files.createParents(item.incoming);await files.createDirectory(item.incoming);}
  for(const item of mapped){await files.createParents(item.target);await files.copyFile(item.source,item.target);}
  await commitComicImport(io,transaction,true);
 }catch(error){
  // 只能恢复本次事务；异常或不匹配时保留检查点供后续处理。
  try{const pending=await io.readJournal();if(pending&&JSON.stringify(pending)===JSON.stringify(transaction))await recoverComicImport(io);}catch{/* 保留检查点以便重试恢复。 */}
  throw error;
 }
}
