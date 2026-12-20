export type DoubleTapMode='off'|'zoom'|'menu';
type Point={x:number;y:number};
/** 可选双击动作启用时延迟单击，避免第一次点击提前翻页。 */
export class TapCoordinator {
  private pending:{point:Point;single:()=>void;timer:ReturnType<typeof setTimeout>}|null=null;
  constructor(private readonly delay=300,private readonly maxDistance=48){}
  cancel(){if(this.pending){clearTimeout(this.pending.timer);this.pending=null;}}
  tap(point:Point,mode:DoubleTapMode,single:()=>void,double:()=>void){
    if(mode==='off'){this.cancel();single();return;}
    const previous=this.pending;
    if(previous){
      this.cancel();
      if(Math.hypot(point.x-previous.point.x,point.y-previous.point.y)<=this.maxDistance){double();return;}
      previous.single();
    }
    const timer=setTimeout(()=>{const pending=this.pending;this.pending=null;pending?.single();},this.delay);
    this.pending={point,single,timer};
  }
}
