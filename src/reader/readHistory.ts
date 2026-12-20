import type {OnlineChapter} from './chapterAdapter';
import {compareTimestampsDescending} from '../util/timestamp';
import {readOfflineComicMetadata} from './offlineLibrary';

export interface ReadHistory {
  source: string; comicId: string; title: string; chapterId: string; chapterTitle: string;
  chapterOrder: number; pageIndex: number; createdAt: string; lastReadAt: string;
  updatedAt?: string; deleted?: boolean;
  description?: string; cover?: Record<string,unknown>; creator?: Record<string,unknown>;
  titleMeta?: unknown[]; metadata?: unknown[];
}
export interface HistoryStorage {getString(key: string): string | undefined; set(key: string, value: string): void; getAllKeys?(): string[]}
const PREFIX = 'reader-history:v1:';

/** MMKV 中每个来源与漫画拥有独立记录，pageIndex 沿用源端的显示页码加一。 */
export class ReadHistoryStore {
  private readonly storage: HistoryStorage;
  constructor(storage: HistoryStorage) {this.storage=storage;}
  private key(source: string, comicId: string): string {return PREFIX + JSON.stringify([source.trim(),comicId]);}
  private read(source: string, comicId: string): ReadHistory | null {
    const raw=this.storage.getString(this.key(source,comicId));
    if (!raw) return null;
    try {
      const value: unknown=JSON.parse(raw);
      if (!value || typeof value!=='object' || Array.isArray(value)) return null;
      const h=value as Partial<ReadHistory>;
      if (h.source!==source.trim() || h.comicId!==comicId || typeof h.chapterId!=='string' || !Number.isInteger(h.pageIndex) || !Number.isInteger(h.chapterOrder)) return null;
      return {...h,title:typeof h.title==='string'?h.title:'',chapterTitle:typeof h.chapterTitle==='string'?h.chapterTitle:'',createdAt:typeof h.createdAt==='string'?h.createdAt:'',lastReadAt:typeof h.lastReadAt==='string'?h.lastReadAt:''} as ReadHistory;
    } catch {return null;}
  }
  get(source: string, comicId: string): ReadHistory | null {
    const history=this.read(source,comicId);
    return history?.deleted ? null : history;
  }
  /** 在线详情补齐旧历史缺失的展示数据，不改变阅读位置、时间或删除状态。 */
  fillMissingMetadata(source:string,comicId:string,value:unknown):void {
    const metadata=readOfflineComicMetadata(value),key=this.key(source,comicId),raw=this.storage.getString(key);if(!metadata||!raw||!this.read(source,comicId))return;
    // 保留原始记录中的其他字段，避免读取时的展示兜底被写回。
    const current=JSON.parse(raw) as ReadHistory;
    const fields=['description','cover','creator','titleMeta','metadata'] as const;
    const missing=fields.filter(field=>current[field]===undefined);if(!missing.length)return;
    const next={...current};for(const field of missing)Object.assign(next,{[field]:metadata[field]});
    this.storage.set(key,JSON.stringify(next));
  }
  /** 按最后更新时间倒序读取；忽略损坏、非历史或已删除记录。 */
  list(): ReadHistory[] {
    if (!this.storage.getAllKeys) throw new Error('存储不支持列举阅读历史');
    const result: ReadHistory[]=[];
    for (const key of this.storage.getAllKeys()) {
      if (!key.startsWith(PREFIX)) continue;
      try {
        const identity: unknown=JSON.parse(key.slice(PREFIX.length));
        if (!Array.isArray(identity) || identity.length!==2 || typeof identity[0]!=='string' || typeof identity[1]!=='string') continue;
        const item=this.get(identity[0],identity[1]);if(item)result.push(item);
      } catch { /* 单条损坏记录不影响其他历史。 */ }
    }
    const timestamp=(item:ReadHistory)=>typeof item.updatedAt==='string'?item.updatedAt:typeof item.lastReadAt==='string'?item.lastReadAt:'';
    return result.sort((a,b)=>compareTimestampsDescending(timestamp(a),timestamp(b)));
  }
  /** 保留删除标记以便后续同步；再次阅读时恢复该记录。 */
  remove(source: string, comicId: string, now = new Date()): boolean {
    const current=this.read(source,comicId);
    if (!current || current.deleted) return false;
    this.storage.set(this.key(source,comicId),JSON.stringify({...current,deleted:true,updatedAt:now.toISOString()}));
    return true;
  }
  save(input: Omit<ReadHistory,'createdAt'|'lastReadAt'>, now = new Date()): ReadHistory {
    if (!input.source.trim() || !input.comicId || !Number.isInteger(input.pageIndex) || input.pageIndex < 2 || !Number.isInteger(input.chapterOrder)) throw new Error('阅读历史数据无效');
    const previous=this.read(input.source,input.comicId), timestamp=now.toISOString();
    // 离线记录没有完整漫画详情，保留上次在线阅读已保存的展示字段。
    const record={...previous,...input,source:input.source.trim(),createdAt:previous?.createdAt || timestamp,lastReadAt:timestamp,updatedAt:timestamp,deleted:false};
    this.storage.set(this.key(record.source,record.comicId),JSON.stringify(record));
    return record;
  }
}

/** 按源端匹配章节 ID、requestId 或字符串 order，再回退到历史 order。 */
export function findHistoryChapter(chapters: readonly OnlineChapter[], history: ReadHistory | null): number {
  if (!history) return -1;
  const id=history.chapterId.trim();
  let index=id ? chapters.findIndex(c=>c.id===id || c.requestId===id || String(c.order)===id) : -1;
  if (index<0 && history.chapterOrder>0) index=chapters.findIndex(c=>c.order===history.chapterOrder);
  if (index<0) index=chapters.findIndex(c=>c.id===String(history.chapterOrder) || c.requestId===String(history.chapterOrder) || String(c.order)===String(history.chapterOrder));
  return index;
}

/** 无匹配章节时按源端回退到第一章。 */
export function resolveHistoryChapter(chapters: readonly OnlineChapter[], history: ReadHistory | null): number {
  if (!chapters.length) return -1;
  return Math.max(0,findHistoryChapter(chapters,history));
}

/** 源端未匹配历史章节时回退首章，仍以漫画级历史页码恢复。 */
export function resolveOfflineHistory(chapters: readonly OnlineChapter[], history: ReadHistory | null): {index:number;page:number;matched:boolean} {
  const match=findHistoryChapter(chapters,history);
  return {index:match>=0?match:chapters.length?0:-1,page:chapters.length&&history?history.pageIndex:2,matched:match>=0};
}

/** 当前纵向单页模式的列表索引与源历史页码换算。 */
export function historyPageToIndex(pageIndex: number, length: number): number {
  if (length<=0) return 0;
  return Math.max(0,Math.min(length-1,Number.isInteger(pageIndex) ? pageIndex-2 : 0));
}
