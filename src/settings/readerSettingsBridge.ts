/** 全局设置页与常驻阅读状态的轻量连接；解绑旧处理器不能移除新处理器。 */
export class ReaderSettingsBridge {
 private handler:(()=>void)|null=null;
 bind(handler:()=>void):()=>void {this.handler=handler;return()=>{if(this.handler===handler)this.handler=null;};}
 open():boolean {if(!this.handler)return false;this.handler();return true;}
}
