/** 章节请求成功后等列表提交，再允许同方向发起下一次请求。 */
export class ChapterCommitGate {
  private pending:number|null=null;
  get waiting():boolean{return this.pending!==null;}
  waitFor(index:number):void{this.pending=index;}
  committed(indices:readonly number[]):void{if(this.pending!==null&&indices.includes(this.pending))this.pending=null;}
}
