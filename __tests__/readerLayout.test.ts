import {slotForStoredPage, storedPageForSlot} from '../src/reader/readerLayout';

test('双页首页留白时，保存的阅读进度能够恢复到对应槽位', () => {
  for (let index = 0; index < 5; index++) {
    const saved = storedPageForSlot(index, true, true);
    expect(slotForStoredPage(saved, true, true, 5)).toBe(index);
  }
});
