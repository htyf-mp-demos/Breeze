/** 阅读流中的图片及章节过渡项；索引指向原始 entries。 */
export type ReaderEntry<T> = {type: 'image'; value: T} | {type: 'transition'; value: T};
export type SlotItem<T> = {entryIndex: number; entry: ReaderEntry<T>};
export type DoublePageSlot<T> =
  | {type: 'transition'; item: SlotItem<T>}
  | {type: 'images'; left?: SlotItem<T>; right?: SlotItem<T>};

/** 按源阅读器规则生成双页槽位；过渡卡独占，首空白在每个章节段重新生效。 */
export function buildDoublePageSlots<T>(entries: ReaderEntry<T>[], insertLeadingBlank = false): DoublePageSlot<T>[] {
  const slots: DoublePageSlot<T>[] = [];
  let index = 0;
  let needLeadingBlank = insertLeadingBlank;
  while (index < entries.length) {
    const item = {entryIndex: index, entry: entries[index]};
    if (item.entry.type === 'transition') {
      slots.push({type: 'transition', item});
      index++;
      needLeadingBlank = insertLeadingBlank;
    } else if (needLeadingBlank) {
      slots.push({type: 'images', right: item});
      index++;
      needLeadingBlank = false;
    } else {
      index++;
      let right: SlotItem<T> | undefined;
      if (index < entries.length && entries[index].type === 'image') {
        right = {entryIndex: index, entry: entries[index++]};
      }
      slots.push({type: 'images', left: item, ...(right ? {right} : {})});
    }
  }
  return slots;
}
