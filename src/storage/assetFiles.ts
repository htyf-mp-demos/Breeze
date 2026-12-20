import type {AssetCandidate} from '../reader/assetPaths';

/** 文件系统接口，size 不存在返回 null，其他 I/O 错误由实现抛出。 */
export interface AssetFileSystem {
  size(path: string): Promise<number | null>;
  read(path: string): Promise<Uint8Array>;
  mkdir(path: string): Promise<void>;
  write(path: string, bytes: Uint8Array): Promise<void>;
  move(from: string, to: string): Promise<void>;
  remove(path: string): Promise<void>;
}
export interface FoundAsset {path: string; location: AssetCandidate['location'] | 'canonicalCache'}
export interface AssetVersionLease {version:number;release:()=>void}

/** 在一个 JS 运行时内按目标路径串行提交，避免同一图片的并发写相互覆盖。 */
export class AssetFiles {
  private readonly queues = new Map<string, Promise<void>>();
  private readonly versions = new Map<string, {version:number;users:number}>();
  private versionSequence=0;
  private sequence = 0;
  private readonly fs: AssetFileSystem;
  constructor(fs: AssetFileSystem) { this.fs = fs; }
  /** 只在图片仍被显示时跟踪版本；最后一个使用者离开后释放路径。 */
  watchVersion(path:string):AssetVersionLease {
    let entry=this.versions.get(path);
    if(!entry){entry={version:++this.versionSequence,users:0};this.versions.set(path,entry);}
    entry.users++;const observed=entry.version;let released=false;
    return {version:observed,release:()=>{if(released)return;released=true;entry!.users--;if(entry!.users===0&&this.versions.get(path)===entry)this.versions.delete(path);}};
  }
  private advance(path:string):void {const entry=this.versions.get(path);if(entry)entry.version=++this.versionSequence;}

  /** 先查下载候选，再查规范缓存；仅接受非空文件。 */
  async find(downloads: readonly AssetCandidate[], cachePath: string): Promise<FoundAsset | null> {
    const download=await this.findDownload(downloads);
    if(download)return download;
    try {if((await this.fs.size(cachePath) ?? 0)>0)return {path:cachePath,location:'canonicalCache'};}catch{/* 源端继续视为未命中。 */}
    return null;
  }

  /** 下载时规范下载优先，其次规范缓存，最后兼容旧下载路径。 */
  async findForDownload(downloads: readonly AssetCandidate[], cachePath: string, skipLegacy=false): Promise<FoundAsset | null> {
    const canonical=await this.findDownload(downloads.filter(item=>item.location==='canonicalDownload'));
    if(canonical)return canonical;
    try {if((await this.fs.size(cachePath) ?? 0)>0)return {path:cachePath,location:'canonicalCache'};}catch{/* 继续检查旧下载。 */}
    return skipLegacy?null:this.findDownload(downloads.filter(item=>item.location==='legacyDownload'));
  }

  /** 离线完整性检查只能接受下载位置，不能把在线缓存当作已下载。 */
  async findDownload(candidates:readonly AssetCandidate[]):Promise<FoundAsset|null>{
    for(const candidate of candidates){try{if((await this.fs.size(candidate.path) ?? 0)>0)return candidate;}catch{/* 尝试下一个下载候选。 */}}
    return null;
  }

  /** 读取已找到的资源；实际读取异常向调用者传播。 */
  read(asset: FoundAsset): Promise<Uint8Array> { return this.fs.read(asset.path); }

  /**
   * 写入同目录临时文件并移动到最终位置；现有非空目标优先。
   * 临时文件和目标必须在同一文件系统，跨进程竞争与平台 move 的原子性需设备验收。
   */
  async write(finalPath: string, bytes: Uint8Array, taskId = '', checkpoint?: {beforeCreate:()=>void;undoCreate:()=>void}): Promise<boolean> {
    if (!bytes.length) throw new Error('不能写入空图片数据');
    const previous = this.queues.get(finalPath) ?? Promise.resolve();
    const operation = previous.catch(() => undefined).then(async()=>{const created=await this.writeLocked(finalPath, bytes, taskId, checkpoint);if(created)this.advance(finalPath);return created;});
    const tail=operation.then(()=>undefined,()=>undefined);
    this.queues.set(finalPath, tail);
    try { return await operation; } finally { if (this.queues.get(finalPath) === tail) this.queues.delete(finalPath); }
  }

  /** 与同路径写入串行，避免删除与提交在本 JS 运行时交错。 */
  async remove(path:string,expectedVersion?:number):Promise<boolean> {
    const previous=this.queues.get(path) ?? Promise.resolve();
    let removed=false;
    const operation=previous.catch(()=>undefined).then(async()=>{if(expectedVersion!==undefined&&this.versions.get(path)?.version!==expectedVersion)return;if(await this.fs.size(path)!==null){await this.fs.remove(path);this.advance(path);removed=true;}});
    this.queues.set(path,operation);
    try{await operation;return removed;}finally{if(this.queues.get(path)===operation)this.queues.delete(path);}
  }

  private async writeLocked(finalPath: string, bytes: Uint8Array, taskId: string, checkpoint?: {beforeCreate:()=>void;undoCreate:()=>void}): Promise<boolean> {
    const index = finalPath.lastIndexOf('/');
    if (index <= 0) throw new Error('最终图片路径必须位于绝对目录');
    const suffix = (taskId.trim() || 'task').replace(/[^a-zA-Z0-9_.-]/g, '_');
    const temporary = `${finalPath}.part.${suffix}.${Date.now()}.${++this.sequence}`;
    let reserved=false;
    try {
      await this.fs.mkdir(finalPath.slice(0, index));
      await this.fs.write(temporary, bytes);
      if ((await this.fs.size(temporary) ?? 0) <= 0) throw new Error('临时图片文件为空');
      const existingSize=await this.fs.size(finalPath);
      if ((existingSize ?? 0) > 0) { await this.fs.remove(temporary); return false; }
      // 在最终文件可见前持久化归属，避免进程中断遗漏已提交的散图。
      if(checkpoint){checkpoint.beforeCreate();reserved=true;}
      // iOS 的 move 不覆盖已有文件；移除已判定为空的损坏目标。
      if(existingSize!==null)await this.fs.remove(finalPath);
      try { await this.fs.move(temporary, finalPath); }
      catch (error) {
        if ((await this.fs.size(finalPath) ?? 0) > 0) { if(reserved){checkpoint!.undoCreate();reserved=false;} await this.fs.remove(temporary); return false; }
        throw error;
      }
      return true;
    } catch (error) {
      if(reserved)checkpoint!.undoCreate();
      try { if (await this.fs.size(temporary) !== null) await this.fs.remove(temporary); } catch { /* 清理失败不覆盖原始错误。 */ }
      throw error;
    }
  }
}
