/** 只允许预览已成功读取尺寸且仍在阅读流中显示的图片。 */
export class ReadyReaderImages<T extends object> {
  private readonly entries = new WeakMap<T, Map<object, string>>();
  add(page:T, uri:string):()=>void {
    let entries=this.entries.get(page);
    if(!entries){entries=new Map();this.entries.set(page,entries);}
    const token={};
    entries.set(token,uri);
    return ()=>{entries.delete(token);if(entries.size===0&&this.entries.get(page)===entries)this.entries.delete(page);};
  }
  get(page:T):string|undefined {return this.entries.get(page)?.values().next().value;}
}
