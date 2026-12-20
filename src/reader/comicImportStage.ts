import {planComicImport,resolveComicImportRoot,type ComicImportPlan} from './comicImportPlan';

/** 仅处理本次新建的临时目录；调用者完成导入或取消后必须释放。 */
export interface ComicImportStageFiles {
 createTempDirectory():Promise<string>;
 extract(zipPath:string,directory:string):Promise<void>;
 listFiles(directory:string):Promise<string[]>;
 readText(path:string):Promise<string>;
 removeTempDirectory(directory:string):Promise<void>;
}
export interface StagedComicImport {directory:string;plan:ComicImportPlan;dispose:()=>Promise<void>}

/** 解压、校验并规划；失败时不保留本次临时文件，也不写入下载书库。 */
export async function stageComicImport(zipPath:string,files:ComicImportStageFiles):Promise<StagedComicImport>{
 if(!zipPath.trim())throw new Error('未选择漫画压缩包');
 const directory=await files.createTempDirectory();let disposed=false;
 const dispose=async()=>{if(disposed)return;await files.removeTempDirectory(directory);disposed=true;};
 try{
  await files.extract(zipPath,directory);
  const names=await files.listFiles(directory),root=resolveComicImportRoot(names),set=new Set(names);
  const original=set.has(`${root}original_comic_info.json`)?'original_comic_info.json':'comic_info.json';
  const parse=async(path:string)=>{const contents=await files.readText(`${directory}/${path}`);try{return JSON.parse(contents) as unknown;}catch{throw new Error(`漫画信息文件格式无效：${path}`);}};
  const originalJson=await parse(root+original),processedJson=await parse(root+'processed_comic_info.json');
  const plan=planComicImport(originalJson,processedJson,names,root);
  return {directory,plan,dispose};
 }catch(error){try{await dispose();}catch{/* 清理失败不掩盖原始导入错误。 */}throw error;}
}
