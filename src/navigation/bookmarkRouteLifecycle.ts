/** 区分打开书签搜索时的临时出栈与用户真正离开书签页。 */
export class BookmarkRouteLifecycle<T=unknown> {
 private open=false;
 private replayExit=false;
 private parentOrigin:T|undefined;
 private parentScreen:string|undefined;
 /** 返回 false 表示页面已在栈中，防止重复打开。 */
 willOpen(parentOrigin?:T,parentScreen?:string):boolean {if(this.open)return false;this.open=true;if(parentOrigin!==undefined)this.parentOrigin=parentOrigin;if(parentScreen!==undefined)this.parentScreen=parentScreen;return true;}
 /** 返回 true 时调用者应通过导航栈返回搜索结果。 */
 willReplay():boolean {if(!this.open)return false;this.replayExit=true;return true;}
 /** 消费关闭原因，供控制器决定是否清理原搜索状态。 */
 didRemove():'replay'|'exit' {this.open=false;const reason=this.replayExit?'replay':'exit';this.replayExit=false;return reason;}
 /** 重放会暂时离开书签页，仅真正退出时消费原搜索来源。 */
 takeParentOrigin():T|undefined {const origin=this.parentOrigin;this.parentOrigin=undefined;return origin;}
 takeParentScreen():string|undefined {const screen=this.parentScreen;this.parentScreen=undefined;return screen;}
}
