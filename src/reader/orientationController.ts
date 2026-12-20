export type ReaderOrientation='auto'|'portrait'|'landscape';
export interface OrientationHost {unlockAllOrientations():Promise<void>;lockToPortrait():Promise<void>;lockToLandscapeLeft():Promise<void>}
/** 源默认竖屏；旧目标的 auto 无源端对应值，按默认值迁移。 */
export function readReaderOrientation(value:string|undefined):ReaderOrientation{return value==='landscape'?'landscape':'portrait';}
/** 与源端按屏幕逻辑最短边判断平板的阈值一致。 */
export function isReaderTablet(width:number,height:number):boolean{return width>0&&height>0&&Math.min(width,height)>=600;}
/** 源端按有效设置判断，写全局值；本漫双页覆盖固定时不重定位页面。 */
export function autoDoubleChange(enabled:boolean,landscape:boolean,globalDouble:boolean,comicDouble?:boolean):{globalDouble:boolean;reposition:boolean}|null {
  if(!enabled||(comicDouble??globalDouble)===landscape)return null;
  return {globalDouble:landscape,reposition:(comicDouble??landscape)===landscape};
}
/** 串行处理方向变更及退出恢复，避免异步调用反序覆盖最后一次选择。 */
export class OrientationController {
  private pending:Promise<void>=Promise.resolve();
  constructor(private readonly host:OrientationHost){}
  set(mode:ReaderOrientation):Promise<void> {
    // TODO(htyf-native): 宿主 SDK 尚无同时允许两个横向/竖向方向的锁定接口，见 docs/htyf-migration-gaps.md。
    const apply=()=>mode==='portrait'?this.host.lockToPortrait():mode==='landscape'?this.host.lockToLandscapeLeft():this.host.unlockAllOrientations();
    const current=this.pending.catch(()=>{}).then(apply);this.pending=current;return current;
  }
  dispose():Promise<void>{return this.set('auto');}
}
