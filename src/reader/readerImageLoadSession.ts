import {ReadyReaderImages} from './readyReaderImages';

/** 跟踪单次图片加载，防止旧请求或失败后的迟到事件改变当前页面。 */
export class ReaderImageLoadSession<T extends object> {
  private active=true;
  private failed=false;
  private removeReady?:()=>void;
  constructor(private readonly page:T,private readonly ready:ReadyReaderImages<T>,private readonly onRatio:(ratio:number)=>void){}
  isActive():boolean{return this.active&&!this.failed;}
  success(uri:string,width:number,height:number):void {
    if(!this.isActive()||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return;
    this.onRatio(height/width);
    this.removeReady??=this.ready.add(this.page,uri);
  }
  fail():boolean {
    if(!this.isActive())return false;
    this.failed=true;this.removeReady?.();this.removeReady=undefined;return true;
  }
  dispose():void {
    if(!this.active)return;
    this.active=false;this.removeReady?.();this.removeReady=undefined;
  }
}
