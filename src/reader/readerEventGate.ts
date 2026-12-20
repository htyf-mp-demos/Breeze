/** 阅读器切换位置或退出时，使上一视图迟到的可见项事件失效。 */
export class ReaderEventGate {
  private generation=0;
  capture():number{return this.generation;}
  advance():void{this.generation++;}
  accepts(generation:number):boolean{return generation===this.generation;}
}
