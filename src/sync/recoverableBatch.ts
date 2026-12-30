/** 供同步合并使用的字符串存储；暂不替换应用现有 MMKV。 */
export interface BatchStorage {getString(key:string):string|undefined;set(key:string,value:string):void;getAllKeys():string[];remove?(key:string):boolean}
export interface BatchChange {key:string;expected:string|null;value:string}
export type RestoreChange=Omit<BatchChange,'value'>&{value:string|null};
const journalKey='reader:sync:pending-batch:v1';

/** 通过预写日志重放未完成批次；单条 set 的持久性依赖底层存储实现。 */
export class RecoverableBatchStorage {
  private recovering=false;
  constructor(private readonly storage:BatchStorage){}
  /** 共享同一个底层对象的包装器必须共用同步锁。 */
  get syncLockIdentity():object {return this.storage instanceof RecoverableBatchStorage?this.storage.syncLockIdentity:this.storage;}
  private readJournal():RestoreChange[]|null {
    const raw=this.storage.getString(journalKey);if(!raw)return null;
    let parsed:unknown;try{parsed=JSON.parse(raw);}catch{throw new Error('同步恢复日志损坏');}
    if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('同步恢复日志损坏');
    const data=parsed as {version?:unknown;changes?:unknown};
    if((data.version!==1&&data.version!==2)||!Array.isArray(data.changes)||!data.changes.length)throw new Error('同步恢复日志损坏');
    const seen=new Set<string>();
    for(const item of data.changes){
      if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('同步恢复日志损坏');
      const change=item as Partial<RestoreChange>;
      if(typeof change.key!=='string'||!change.key||change.key===journalKey||seen.has(change.key)||!(change.expected===null||typeof change.expected==='string')||(typeof change.value!=='string'&&!(data.version===2&&change.value===null&&this.storage.remove)))throw new Error('同步恢复日志损坏');
      seen.add(change.key);
    }
    return data.changes as RestoreChange[];
  }
  recover():void {
    if(this.recovering)throw new Error('同步恢复正在进行');
    this.recovering=true;
    try{
      const changes=this.readJournal();if(!changes)return;
      // 重放前检查全部键，防止未经包装的写入被旧日志覆盖。
      for(const change of changes){const current=this.storage.getString(change.key)??null;if(current!==change.expected&&current!==change.value)throw new Error('同步恢复期间数据发生变化');}
      for(const change of changes){
        if((this.storage.getString(change.key)??null)===change.value)continue;
        if(change.value===null){
          if(!this.storage.remove?.(change.key))throw new Error('无法删除旧记录');
        }else this.storage.set(change.key,change.value);
      }
      this.storage.set(journalKey,'');
    }finally{this.recovering=false;}
  }
  getString(key:string):string|undefined {this.recover();return this.storage.getString(key);}
  getAllKeys():string[] {this.recover();return this.storage.getAllKeys().filter(key=>key!==journalKey);}
  set(key:string,value:string):void {if(key===journalKey)throw new Error('同步日志键不可直接写入');this.recover();this.storage.set(key,value);}
  commit(changes:readonly BatchChange[]):void {this.writeBatch(changes,1);}
  commitRestore(changes:readonly RestoreChange[]):void {this.writeBatch(changes,2);}
  private writeBatch(changes:readonly RestoreChange[],version:1|2):void {
    this.recover();if(!changes.length)return;
    const seen=new Set<string>();
    for(const change of changes){
      if(!change.key||change.key===journalKey||seen.has(change.key)||!(change.expected===null||typeof change.expected==='string')||(typeof change.value!=='string'&&!(version===2&&change.value===null&&this.storage.remove)))throw new Error('同步批次无效');
      seen.add(change.key);if((this.storage.getString(change.key)??null)!==change.expected)throw new Error('同步数据已变化，请重新合并');
    }
    this.storage.set(journalKey,JSON.stringify({version,changes}));this.recover();
  }
}
