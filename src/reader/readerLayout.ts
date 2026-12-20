/** 与源端阅读模式相同的历史页码规则；历史值为显示页码 + 1。 */
export function storedPageForSlot(slot: number, doublePage: boolean, leadingBlank: boolean): number {
  const index = Math.max(0, Math.trunc(slot));
  if (!doublePage) return index + 2;
  return (leadingBlank ? index === 0 ? 1 : index * 2 : index * 2 + 1) + 1;
}

export function slotForStoredPage(page: number, doublePage: boolean, leadingBlank: boolean, count: number): number {
  if (count <= 0) return 0;
  const value = Number.isFinite(page) ? Math.trunc(page) : 1;
  let slot = 0;
  if (value > 1) slot = !doublePage ? value - 2 : !leadingBlank ? Math.floor((value - 2) / 2) : value <= 2 ? 0 : Math.floor((value - 1) / 2);
  return Math.max(0, Math.min(count - 1, slot));
}

/** 连续流尚未就绪时，按当前章节主图重算新布局的历史页码。 */
export function pageAfterDoublePageToggle(page:number,fromDouble:boolean,toDouble:boolean,leadingBlank:boolean,imageCount:number):number {
  if(fromDouble===toDouble||imageCount<=0)return page;
  const slotCount=(double:boolean)=>double?Math.ceil((imageCount+(leadingBlank?1:0))/2):imageCount;
  const oldSlot=slotForStoredPage(page,fromDouble,leadingBlank,slotCount(fromDouble));
  const mapped=slotForStoredPage(storedPageForSlot(oldSlot,fromDouble,leadingBlank),toDouble,leadingBlank,slotCount(toDouble));
  const newSlot=Math.max(0,Math.min(slotCount(toDouble)-1,mapped));
  return storedPageForSlot(newSlot,toDouble,leadingBlank);
}
