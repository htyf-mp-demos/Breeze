import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ReaderHistorySampler } from '../src/reader/readerHistorySampler';
const page = {
  source: 'a',
  comicId: '1',
  title: 'book',
  chapterId: 'a',
  chapterOrder: 1,
  chapterTitle: 'one',
  pageIndex: 2,
};
test('快速翻页只采样最新位置，原地 30 秒刷新，退出不重写', () => {
  const writes: number[] = [];
  const h = new ReaderHistorySampler(
    p => writes.push(p.pageIndex),
    () => true,
  );
  h.observe(page);
  h.observe({ ...page, pageIndex: 8 });
  h.sample(false, 500);
  h.sample(false, 30499);
  assert.deepEqual(writes, [8]);
  h.sample(false, 30500);
  h.stop();
  assert.deepEqual(writes, [8, 8]);
});
test('切后台立即补存，同页换章和再次进入均能落盘', () => {
  const writes: string[] = [];
  const h = new ReaderHistorySampler(
    p => writes.push(p.chapterId),
    () => true,
  );
  h.observe(page);
  h.sample(true);
  h.sample(true);
  h.observe({ ...page, chapterId: 'b' });
  h.stop();
  h.stop();
  h.observe(page);
  h.stop();
  assert.deepEqual(writes, ['a', 'b', 'a']);
});
test('写入失败可以重试，停留时不覆盖已同步或删除的历史', () => {
  let attempts = 0;
  const h = new ReaderHistorySampler(
    () => {
      if (++attempts === 1) throw Error('storage');
    },
    () => false,
  );
  h.observe(page);
  assert.throws(() => h.sample(false, 500), /storage/);
  h.sample(false, 1000);
  h.sample(false, 31000);
  h.stop();
  assert.equal(attempts, 2);
});

test('翻页和定时刷新不重复标记已读，换章、换源和重新进入会标记', () => {
  const flags: boolean[] = [];
  const h = new ReaderHistorySampler(
    (_page, entered) => flags.push(entered),
    () => true,
  );
  h.observe(page);
  h.sample(false, 1);
  h.observe({ ...page, pageIndex: 3 });
  h.sample(false, 501);
  h.sample(false, 30501);
  h.observe({ ...page, chapterId: 'b' });
  h.sample(false, 31001);
  h.observe({ ...page, chapterId: 'b', source: 'second' });
  h.stop();
  h.observe({ ...page, chapterId: 'b', source: 'second' });
  h.stop();
  assert.deepEqual(flags, [true, false, false, true, true, true]);
});
