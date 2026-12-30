import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ColumnViewport } from '../src/reader/columnViewport';
import {
  buildChapterStream,
  type StreamChapter,
  type StreamSlot,
} from '../src/reader/chapterStream';

const chapter = (index: number, count = 4): StreamChapter => ({
  index,
  snapshot: {
    epId: String(index),
    epName: String(index),
    epPages: String(count),
    length: count,
    docs: Array.from({ length: count }, (_, i) => ({
      id: String(i),
      path: i + '.jpg',
      originalName: '',
      fileServer: '',
      storageChapterId: '',
      extern: {},
    })),
  },
});
const catalog = Array.from({ length: 6 }, (_, i) => ({ name: String(i) }));
const cells = (slots: StreamSlot[], ...ids: number[]) =>
  ids.map(index => ({ item: slots[index], index }));

test('向前插入时衔接卡原地转为已加载状态，忽略旧回调和顶部瞬态', () => {
  const first = chapter(2),
    previous = chapter(1, 20);
  const before = buildChapterStream([first], false, false, catalog);
  const after = buildChapterStream([previous, first], false, false, catalog);
  const viewport = new ColumnViewport(before);
  assert.ok(viewport.observe(cells(before, 0)));
  assert.equal(viewport.takePage()?.key, 'transition-2');
  viewport.beginPrepend(1);
  viewport.commit(after);
  assert.equal(viewport.cells[0].index, 21);
  assert.equal(viewport.cells[0].item.kind, 'transition');
  assert.equal(viewport.observe(cells(before, 0, 1)), false);
  assert.equal(viewport.observe(cells(after, 0, 1)), false);
  assert.equal(viewport.takePage(), null);
  assert.equal(viewport.finishPrepend(), false);
  assert.equal(viewport.takePage(), null);
  assert.equal(viewport.observe(cells(before, 1)), false);
  assert.ok(viewport.observe(cells(after, 19, 20, 21)));
  assert.equal(viewport.takePage()?.key, '1-19');
});

test('隐藏卡片和双页留白时，先追加再前插仍保留原页，等待实际提交', () => {
  const a = chapter(1),
    b = chapter(2),
    prev = chapter(0, 8);
  const stream = (chapters: StreamChapter[]) =>
    buildChapterStream(chapters, true, true, catalog, false);
  const slots = stream([a]),
    viewport = new ColumnViewport(slots);
  viewport.observe(cells(slots, 0));
  assert.equal(viewport.takePage()?.key, '1-0');
  viewport.beginPrepend(0);
  viewport.commit(stream([a, b]));
  assert.equal(viewport.finishPrepend(), false);
  assert.equal(viewport.settling, true);
  const next = stream([prev, a, b]);
  viewport.commit(next);
  const i = viewport.cells[0].index;
  assert.ok(i > 0);
  assert.equal(viewport.observe(cells(next, i, i + 1)), false);
  assert.equal(viewport.finishPrepend(), true);
  assert.equal(viewport.takePage()?.key, '1-1');
  assert.equal(viewport.settling, false);
});

test('视口边缘变化不重复提交历史，切到其他章节后返回仍提交', () => {
  const slots = buildChapterStream(
    [chapter(0), chapter(1)],
    false,
    false,
    catalog,
    false,
  );
  const viewport = new ColumnViewport(slots);
  viewport.observe(cells(slots, 0, 1, 2));
  assert.equal(viewport.takePage()?.key, '0-1');
  viewport.observe(cells(slots, 0, 1));
  assert.equal(viewport.takePage(), null);
  viewport.observe(cells(slots, 4));
  assert.equal(viewport.takePage()?.key, '1-0');
  viewport.observe(cells(slots, 1));
  assert.equal(viewport.takePage()?.key, '0-1');
});
