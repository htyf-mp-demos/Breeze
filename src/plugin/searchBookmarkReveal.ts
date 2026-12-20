type ListHandle = {
 scrollToIndex: (options: {index: number; animated: boolean; viewPosition: number}) => void;
 scrollToOffset: (options: {offset: number; animated: boolean}) => void;
};
type Failure = {index: number; averageItemLength: number};

/** FlatList 多列以行作为虚拟单元；先滚近未测量的行，渲染后再定位。 */
export class SearchBookmarkReveal {
 private timer: ReturnType<typeof setTimeout>|null = null;
 private target: number|null = null;
 private attempts = 0;
 private failed = false;
 constructor(private readonly list: () => ListHandle|null) {}
 get pending(): boolean { return this.target !== null; }
 start(itemIndex: number, columns: number): void {
  this.cancel();
  if (!Number.isInteger(itemIndex) || itemIndex < 0 || !Number.isInteger(columns) || columns < 1) return;
  this.target = Math.floor(itemIndex / columns);
  this.attempt();
 }
 cancel(): void {
  if (this.timer !== null) clearTimeout(this.timer);
  this.timer = null; this.target = null; this.attempts = 0;
 }
 onFailure = ({index, averageItemLength}: Failure): void => {
  if (index !== this.target) return;
  this.failed = true;
  const length = Number.isFinite(averageItemLength) && averageItemLength > 0 ? averageItemLength : 173;
  this.list()?.scrollToOffset({offset:Math.max(0,index*length),animated:false});
  this.retry();
 };
 private retry(): void {
  if (this.attempts >= 12) { this.cancel(); return; }
  if (this.timer !== null) clearTimeout(this.timer);
  this.timer = setTimeout(()=>{this.timer=null;this.attempt();},150);
 }
 private attempt(): void {
  if (this.target === null) return;
  this.attempts++;
  const list = this.list();
  if (!list) { this.retry(); return; }
  this.failed = false;
  list.scrollToIndex({index:this.target,animated:true,viewPosition:0});
  if (!this.failed) this.cancel();
 }
}
