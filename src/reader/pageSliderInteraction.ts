/** 拖动短暂停顿后跳页；新位置会取消之前尚未执行的跳转。 */
export class PageSliderInteraction {
  private jumpTimer:ReturnType<typeof setTimeout>|null=null;
  private hideTimer:ReturnType<typeof setTimeout>|null=null;
  private step:number;
  constructor(initial:number,private readonly actions:{jump:(step:number)=>void;preview:(step:number|null)=>void;haptic:()=>void}){this.step=initial;}
  sync(step:number){this.step=step;}
  start(step:number){this.cancel();this.step=step;}
  change(step:number){
    if(step===this.step)return;
    this.step=step;this.actions.haptic();this.actions.preview(step);
    if(this.jumpTimer)clearTimeout(this.jumpTimer);if(this.hideTimer)clearTimeout(this.hideTimer);
    this.jumpTimer=setTimeout(()=>{this.jumpTimer=null;this.actions.jump(step);},300);
    this.hideTimer=setTimeout(()=>{this.hideTimer=null;this.actions.preview(null);},650);
  }
  finish(step:number){this.change(step);}
  cancel(){if(this.jumpTimer)clearTimeout(this.jumpTimer);if(this.hideTimer)clearTimeout(this.hideTimer);this.jumpTimer=null;this.hideTimer=null;this.actions.preview(null);}
}
