/** 持有一次图源切换后的动作，取消或消费后旧异步结果不能再次执行。 */
export class PendingSourceAction<T extends {source:string}> {
  private value:T|null=null;
  set(value:T):void {this.value=value;}
  peek():T|null {return this.value;}
  take(source:string):T|null {
    if(this.value?.source!==source)return null;
    const value=this.value;this.value=null;return value;
  }
  cancel():T|null {const value=this.value;this.value=null;return value;}
}
