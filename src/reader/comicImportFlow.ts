import type {StagedComicImport} from './comicImportStage';

type Picked={path:string;dispose:()=>Promise<void>};
/** 文件选择、确认和执行统一管理临时文件；取消不写入下载书架。 */
export async function runComicImportFlow(options:{pick:()=>Promise<Picked|null>;stage:(path:string)=>Promise<StagedComicImport>;readRecord:(source:string,comicId:string)=>string|null;confirm:(title:string)=>Promise<boolean>;write:(stage:StagedComicImport,expected:string|null)=>Promise<void>;onCleanupError?:(errors:unknown[])=>void}):Promise<{title:string}|null>{
 const picked=await options.pick();if(!picked)return null;let staged:StagedComicImport|undefined;
 try{
  staged=await options.stage(picked.path);const {source,comicId,title}=staged.plan,expected=options.readRecord(source,comicId);
  if(expected&&!await options.confirm(title))return null;
  await options.write(staged,expected);return {title};
 }finally{
  const errors:unknown[]=[];
  try{await staged?.dispose();}catch(error){errors.push(error);}
  try{await picked.dispose();}catch(error){errors.push(error);}
  if(errors.length)options.onCleanupError?.(errors);
 }
}
