import type {HistoryStorage} from './readHistory';
import {compareTimestampsDescending} from '../util/timestamp';

export interface FavoriteComic {
  source: string; comicId: string; title: string; description: string;
  cover: Record<string, unknown>; creator: Record<string, unknown>;
  titleMeta: unknown[]; metadata: unknown[];
  createdAt: string; updatedAt: string; deleted: boolean;
}
type FavoriteInput = Omit<FavoriteComic, 'createdAt'|'updatedAt'|'deleted'>;
const PREFIX='reader-favorite:v1:';

/** 保留源端的软删除与恢复时 createdAt 不变语义。 */
export class FavoriteStore {
  private readonly storage: HistoryStorage;
  constructor(storage: HistoryStorage){this.storage=storage;}
  private key(source:string,comicId:string){return PREFIX+JSON.stringify([source.trim(),comicId]);}
  private read(source:string,comicId:string):FavoriteComic|null {
    try {
      const raw=this.storage.getString(this.key(source,comicId));if(!raw)return null;
      const value:unknown=JSON.parse(raw);
      if(!value||typeof value!=='object'||Array.isArray(value))return null;
      const record=value as Partial<FavoriteComic>;
      if(record.source!==source.trim()||record.comicId!==comicId||typeof record.title!=='string'||typeof record.createdAt!=='string'||typeof record.updatedAt!=='string')return null;
      return record as FavoriteComic;
    } catch {return null;}
  }
  get(source:string,comicId:string):FavoriteComic|null {const item=this.read(source,comicId);return item?.deleted?null:item;}
  list():FavoriteComic[] {
    if(!this.storage.getAllKeys)throw new Error('存储不支持列举收藏');
    const result:FavoriteComic[]=[];
    for(const key of this.storage.getAllKeys()){
      if(!key.startsWith(PREFIX))continue;
      try{const id:unknown=JSON.parse(key.slice(PREFIX.length));if(!Array.isArray(id)||id.length!==2||typeof id[0]!=='string'||typeof id[1]!=='string')continue;const item=this.get(id[0],id[1]);if(item)result.push(item);}catch{/* 忽略损坏记录。 */}
    }
    return result.sort((a,b)=>compareTimestampsDescending(a.updatedAt,b.updatedAt));
  }
  add(input:FavoriteInput,now=new Date()):FavoriteComic {
    if(!input.source.trim()||!input.comicId.trim())throw new Error('收藏身份无效');
    const previous=this.read(input.source,input.comicId), timestamp=now.toISOString();
    if(previous&&!previous.deleted)return previous;
    const item={...input,source:input.source.trim(),createdAt:previous?.createdAt ?? timestamp,updatedAt:timestamp,deleted:false};
    this.storage.set(this.key(item.source,item.comicId),JSON.stringify(item));return item;
  }
  remove(source:string,comicId:string,now=new Date()):boolean {
    const item=this.get(source,comicId);if(!item)return false;
    this.storage.set(this.key(source,comicId),JSON.stringify({...item,deleted:true,updatedAt:now.toISOString()}));return true;
  }
}
