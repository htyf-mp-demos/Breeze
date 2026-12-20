/** 恢复详情时忽略尚未完成测量的初始滚动，直到目标位置真正可达。 */
export class DetailScrollRestore {
 private generation=0;
 private pending:{key:string;offset:number;attempted:boolean;expired:boolean}|null=null;
 begin(key:string,offset:number){this.generation++;this.pending=offset>0&&Number.isFinite(offset)?{key,offset,attempted:false,expired:false}:null;}
 cancel(){this.generation++;this.pending=null;}
 ticket(){return this.generation;}
 isPending(key:string,ticket=this.generation){return this.pending?.key===key&&ticket===this.generation;}
 target(key:string,viewport:number,content:number):number|null {
  const pending=this.pending;if(!pending||pending.key!==key||!Number.isFinite(viewport)||!Number.isFinite(content)||viewport<=0||content<=0)return null;
  const max=Math.max(0,content-viewport);if(max<pending.offset-1&&!pending.expired)return null;
  if(pending.expired)pending.offset=Math.min(pending.offset,max);pending.attempted=true;return pending.offset;
 }
 observe(key:string,offset:number):boolean {
  const pending=this.pending;if(!pending||pending.key!==key)return true;
  if(pending.attempted&&Math.abs(offset-pending.offset)<=1){this.pending=null;return true;}
  return false;
 }
 fallback(key:string,viewport:number,content:number):number|null {
  const pending=this.pending;if(!pending||pending.key!==key)return null;
  if(!Number.isFinite(viewport)||!Number.isFinite(content)||viewport<=0||content<=0){pending.expired=true;return null;}
  this.pending=null;return Math.min(pending.offset,Math.max(0,content-viewport));
 }
}
