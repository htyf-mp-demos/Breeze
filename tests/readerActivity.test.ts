import test from 'node:test';
import assert from 'node:assert/strict';
import { readerActivity } from '../src/reader/readerActivity';
import {
  downloadOfflineChapter,
  OfflineLibrary,
} from '../src/reader/offlineLibrary';

const chapter = {
  id: 'logical',
  name: '一',
  order: 1,
  groupTitle: '',
  extern: {},
};
const docs = ['a', 'b', 'c'].map(id => ({
  id,
  path: id,
  originalName: '',
  fileServer: '',
  storageChapterId: '',
  extern: {},
}));
const snapshot = {
  epId: 'logical',
  epName: '一',
  length: 3,
  epPages: '3',
  docs,
};
function options() {
  const data = new Map<string, string>();
  const library = new OfflineLibrary({
    getAllKeys: () => Array.from(data.keys()),
    getString: k => data.get(k),
    set: (k, v) => {
      data.set(k, v);
    },
  });
  return {
    source: 'custom',
    comicId: 'c',
    title: '',
    library,
    chapter,
    snapshot,
    concurrency: 3,
  };
}

test('阅读时串行，退出后立即恢复并发，不重复领取图片', async t => {
  const session = readerActivity.enter();
  t.after(session.dispose);
  const started: string[] = [];
  let release!: () => void;
  const first = new Promise<void>(resolve => {
    release = resolve;
  });
  const task = downloadOfflineChapter({
    ...options(),
    savePage: async page => {
      started.push(page.id);
      if (page.id === 'a') await first;
    },
  });
  assert.deepEqual(started, ['a']);
  session.dispose();
  await Promise.resolve();
  assert.deepEqual(started, ['a', 'b', 'c']);
  release();
  await task;
});

test('重叠阅读页中旧页卸载不会抢跑，滚动中取消不落库', async t => {
  const old = readerActivity.enter(),
    current = readerActivity.enter();
  t.after(current.dispose);
  current.setScrolling(true);
  old.dispose();
  old.setScrolling(false);
  const controller = new AbortController(),
    input = options();
  let started = 0;
  const task = downloadOfflineChapter({
    ...input,
    signal: controller.signal,
    savePage: async () => {
      started++;
    },
  });
  controller.abort();
  await assert.rejects(task, /取消/);
  assert.equal(started, 0);
  assert.equal(input.library.list().length, 0);
});

test('持续慢滑允许下载继续，停止滚动唤醒所有等待者', async t => {
  const session = readerActivity.enter();
  t.after(session.dispose);
  session.setScrolling(true);
  let count = 0;
  const task = downloadOfflineChapter({
    ...options(),
    savePage: async () => {
      count++;
      session.setScrolling(false);
    },
  });
  assert.equal(count, 0);
  await task;
  assert.equal(count, 3);
});
