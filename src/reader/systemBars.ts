/** 菜单显示或离开阅读器时恢复状态栏；可选择阅读时保留状态栏。 */
export function hideReaderStatusBar(inReader:boolean,menuVisible:boolean,keepStatusBar:boolean):boolean {
  return inReader&&!menuVisible&&!keepStatusBar;
}

/** 仅在根视图未处理顶部安全区时，为纵向阅读内容补上异形屏留白。 */
export function readerTopPadding(enabled:boolean,_menuVisible:boolean,keepStatusBar:boolean,safeTop:number):number {
  if(!enabled||keepStatusBar||!Number.isFinite(safeTop))return 0;
  return Math.max(0,safeTop);
}

/** 条漫列表末尾保留 50 点，并固定补上底部安全区；菜单不改变内容布局。 */
export function readerBottomPadding(_menuVisible:boolean,safeBottom:number):number {
  return 50+(!Number.isFinite(safeBottom)?0:Math.max(0,safeBottom));
}
