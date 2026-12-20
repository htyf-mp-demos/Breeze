import type {ImportTransactionRecord} from './comicImportTransaction';

/** 恢复前重新计算规范漫画目录；持久化数据本身不能授权文件删除。 */
export function validateComicImportJournalScope(value:unknown,identity:{source:string;comicId:string},targets:readonly string[]):ImportTransactionRecord {
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('导入检查点无效');
 const record=value as ImportTransactionRecord;
 if(record.source!==identity.source||record.comicId!==identity.comicId||!Array.isArray(record.directories)||record.directories.length!==targets.length||!targets.length||new Set(targets).size!==targets.length)throw new Error('导入检查点身份无效');
 let token:string|undefined;
 const seen=new Set<string>();
 for(const item of record.directories){
  if(!item||typeof item.target!=='string'||typeof item.incoming!=='string'||typeof item.backup!=='string'||typeof item.existed!=='boolean'||!targets.includes(item.target)||seen.has(item.target))throw new Error('导入检查点目录无效');
  seen.add(item.target);
  const prefix=`${item.target}.import-`,suffix='.incoming';
  if(!item.incoming.startsWith(prefix)||!item.incoming.endsWith(suffix))throw new Error('导入检查点暂存路径无效');
  const current=item.incoming.slice(prefix.length,-suffix.length);
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(current)||item.backup!==`${prefix}${current}.backup`||(token!==undefined&&token!==current))throw new Error('导入检查点备份路径无效');
  token=current;
 }
 if((record.before!==null&&typeof record.before!=='string')||typeof record.after!=='string'||!record.after||record.before===record.after)throw new Error('导入检查点记录无效');
 let after:unknown;try{after=JSON.parse(record.after);}catch{throw new Error('导入检查点记录无效');}
 if(!after||typeof after!=='object'||Array.isArray(after)||(after as Record<string,unknown>).source!==identity.source||(after as Record<string,unknown>).comicId!==identity.comicId)throw new Error('导入检查点记录身份无效');
 return record;
}
