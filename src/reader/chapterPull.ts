/** 记录触点到达列表边缘后的位移，避免把普通滚动距离当作拉动距离。 */
export class ChapterPullTracker {
  private y:number;
  private top:number|null=null;
  private bottom:number|null=null;
  constructor(y:number,offset:number,maxOffset:number){this.y=y;this.observe(y,offset,maxOffset);}
  observe(y:number,offset:number,maxOffset:number):void {
    if(![y,offset,maxOffset].every(Number.isFinite)){this.top=null;this.bottom=null;return;}
    this.y=y;
    if(offset<=1)this.top??=y;else this.top=null;
    if(offset>=Math.max(0,maxOffset)-1)this.bottom??=y;else this.bottom=null;
  }
  scroll(offset:number,maxOffset:number):void {this.observe(this.y,offset,maxOffset);}
  feedback(viewportHeight:number):{direction:'previous'|'next';armed:boolean}|null {
    if(!Number.isFinite(viewportHeight)||viewportHeight<=0)return null;
    const down=this.top===null?0:this.y-this.top,up=this.bottom===null?0:this.bottom-this.y;
    if(down>3)return {direction:'previous',armed:down>=viewportHeight/8};
    if(up>3)return {direction:'next',armed:up>=viewportHeight/8};
    return null;
  }
  direction(viewportHeight:number):'previous'|'next'|null {
    const current=this.feedback(viewportHeight);
    return current?.armed?current.direction:null;
  }
}
