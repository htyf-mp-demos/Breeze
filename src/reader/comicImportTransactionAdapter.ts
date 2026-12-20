import {validateComicImportJournalScope} from './comicImportJournalScope';
import type {ImportTransactionIO,ImportTransactionRecord} from './comicImportTransaction';
import type {BatchChange} from '../sync/recoverableBatch';

type Identity={source:string;comicId:string};
type Storage={getString:(key:string)=>string|undefined;set:(key:string,value:string)=>void};
type Files={exists:(path:string)=>Promise<boolean>;move:(from:string,to:string)=>Promise<void>;remove:(path:string)=>Promise<void>};
const journalPrefix='reader:comic-import:v1:';
const key=(id:Identity)=>JSON.stringify([id.source,id.comicId]);
export const comicImportJournalKey=(id:Identity)=>journalPrefix+key(id);

/** 把空检查点作为批次前置条件，防止规划后导入开始并交错删除索引。 */
export function comicImportGuardChange(storage:Pick<Storage,'getString'>,identity:Identity):BatchChange {
 const journalKey=comicImportJournalKey({source:identity.source.trim(),comicId:identity.comicId}),expected=storage.getString(journalKey)??null;
 if(expected)throw new Error('该漫画的导入尚未恢复');
 return {key:journalKey,expected,value:expected??''};
}

/** 仅返回非空检查点；异常键不得静默跳过。 */
export function pendingComicImports(storage:Storage & {getAllKeys:()=>string[]}):Identity[]{
 const result:Identity[]=[];
 for(const entry of storage.getAllKeys()){
  if(!entry.startsWith(journalPrefix)||!storage.getString(entry))continue;
  let value:unknown;try{value=JSON.parse(entry.slice(journalPrefix.length));}catch{throw new Error('导入检查点键损坏');}
  if(!Array.isArray(value)||value.length!==2||typeof value[0]!=='string'||!value[0]||value[0]!==value[0].trim()||typeof value[1]!=='string'||!value[1].trim())throw new Error('导入检查点键损坏');
  const identity={source:value[0],comicId:value[1]};if(comicImportJournalKey(identity)!==entry)throw new Error('导入检查点键损坏');result.push(identity);
 }
 return result;
}

/** 将事务限定到指定漫画的规范目录；调用方需持有该漫画的下载锁。 */
export function createComicImportTransactionIO(options:{identity:Identity;targets:readonly string[];storage:Storage;files:Files;commit:(after:string,before:string|null)=>void}):ImportTransactionIO {
 const {identity,targets,storage,files}=options;
 if(!identity.source||identity.source!==identity.source.trim()||!identity.comicId.trim())throw new Error('导入事务身份无效');
 const journalKey=comicImportJournalKey(identity),recordKey='reader-download:v1:'+key(identity);
 const validate=(value:unknown)=>validateComicImportJournalScope(value,identity,targets);
 const readJournal=async()=>{const raw=storage.getString(journalKey);if(!raw)return null;let parsed:unknown;try{parsed=JSON.parse(raw);}catch{throw new Error('导入检查点损坏');}return validate(parsed);};
 return {
  readJournal,
  async writeJournal(record:ImportTransactionRecord|null){if(record)validate(record);storage.set(journalKey,record?JSON.stringify(record):'');},
  async readRecord(source,comicId){if(source!==identity.source||comicId!==identity.comicId)throw new Error('导入记录身份无效');return storage.getString(recordKey)??null;},
  async commitRecord(record){validate(record);if(JSON.stringify(await readJournal())!==JSON.stringify(record))throw new Error('导入检查点已变化');options.commit(record.after,record.before);},
  exists:files.exists,move:files.move,remove:files.remove,
 };
}
