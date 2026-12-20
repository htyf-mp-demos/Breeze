/** 已提交或准备提交的下载文件检查点；按图源、漫画和章节隔离。 */
type Storage={getString:(key:string)=>string|undefined;set:(key:string,value:string)=>void};
export interface DownloadIdentity {source:string;comicId:string;chapterId:string}
export class DownloadJournal {
  constructor(private readonly storage:Storage){}
  private key(id:DownloadIdentity){return 'reader:downloadJournal:v1:'+JSON.stringify([id.source,id.comicId,id.chapterId]);}
  list(id:DownloadIdentity):string[]{
    const raw=this.storage.getString(this.key(id));if(!raw)return [];
    let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('下载文件检查点损坏');}
    if(!Array.isArray(value)||value.some(path=>typeof path!=='string'||!path))throw new Error('下载文件检查点损坏');
    return [...new Set(value as string[])];
  }
  add(id:DownloadIdentity,path:string):boolean{const paths=this.list(id);if(paths.includes(path))return false;this.storage.set(this.key(id),JSON.stringify([...paths,path]));return true;}
  remove(id:DownloadIdentity,path:string){const paths=this.list(id);this.storage.set(this.key(id),JSON.stringify(paths.filter(item=>item!==path)));}
  clear(id:DownloadIdentity){this.storage.set(this.key(id),'[]');}
}
