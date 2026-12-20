import type {ReadPage} from './readSnapshot';
import {buildChapterStream,chapterStreamSlotKey,type StreamPosition} from './chapterStream';

export interface PrefetchPage {page:ReadPage;chapterId:string}
/** 与源端一致，只从已加入连续阅读流的槽位选取后续图片。 */
export function nextStreamPrefetchPages(position:StreamPosition,doublePage:boolean,leadingBlank:boolean,count:number,catalog:readonly {name:string}[]):PrefetchPage[] {
  const slots=buildChapterStream(position.chapters,doublePage,leadingBlank,catalog);
  const current=slots.findIndex(slot=>chapterStreamSlotKey(slot)===position.currentKey);
  if(current<0||count<=0)return [];
  const result:PrefetchPage[]=[];
  for(const slot of slots.slice(current+1)){
    if(slot.kind!=='page')continue;
    for(const page of slot.pages){if(page)result.push({page,chapterId:slot.chapter.snapshot.epId});if(result.length>=count)return result;}
  }
  return result;
}

/** 新位置保留仍需的预取；离开范围或销毁时取消不再需要的等待。 */
export class ImagePrefetch {
  private generation=0;
  private readonly activeKeys=new Map<string,AbortController>();
  private disposed=false;
  constructor(private readonly load:(item:PrefetchPage,signal:AbortSignal)=>Promise<unknown>){}
  private key(item:PrefetchPage){return JSON.stringify([item.chapterId,item.page.storageChapterId,item.page.path,item.page.fileServer,item.page.extern]);}
  schedule(items:PrefetchPage[]){
    if(this.disposed)return;
    const generation=++this.generation,seen=new Set<string>();
    const queue=items.filter(item=>{const key=this.key(item);if(seen.has(key))return false;seen.add(key);return true;});
    for(const [key,controller] of this.activeKeys)if(!seen.has(key)){this.activeKeys.delete(key);controller.abort();}
    void this.drain(generation,queue);
  }
  dispose(){this.disposed=true;this.generation++;for(const controller of this.activeKeys.values())controller.abort();this.activeKeys.clear();}
  private async drain(generation:number,queue:PrefetchPage[]){
    for(const item of queue){
      if(this.disposed||generation!==this.generation)return;
      const key=this.key(item);if(this.activeKeys.has(key))continue;
      const controller=new AbortController();this.activeKeys.set(key,controller);
      try{await this.load(item,controller.signal);}catch{/* 显示时仍可重试。 */}finally{if(this.activeKeys.get(key)===controller)this.activeKeys.delete(key);}
    }
  }
}
