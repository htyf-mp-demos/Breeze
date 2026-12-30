import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RecoverableBatchStorage } from '../src/sync/recoverableBatch';
import {
  planExpandedReaderSync,
  snapshotExpandedReaderSync,
  commitExpandedReaderSync,
} from '../src/sync/planExpandedReaderSync';
import { materializeReaderPayload } from '../src/sync/materializeReaderPayload';
import { SearchSubscriptionStore } from '../src/plugin/searchSubscriptionStore';
import { markChapterRead } from '../src/reader/readChapter';
const clock = {
  deviceId: 'device',
  mergeNow: 10,
  conflictNow: 11,
  linkNow: 12,
  folderNow: 13,
  newSyncId: () => {
    throw Error('不应生成 ID');
  },
};
const t = '2026-01-02T03:04:05.001001Z',
  newer = '2026-01-02T03:04:05.001002Z';
const page = {
  source: 'p',
  comicId: 'c',
  chapterId: 'a',
  chapterOrder: 1,
  chapterTitle: 'one',
};
const first = {
  id: 'a',
  title: 'A',
  cover: { url: 'https://example.test/cover' },
};
const query = {
  source: 'p',
  keyword: '猫',
  extern: { sort: 'date' },
  uniqueKey: 'sub:p:test',
};
function preview(raw: Record<string, unknown>) {
  return { path: '', histories: [], favorites: [], readPreferences: [], raw };
}
function setup() {
  const values = new Map<string, string>();
  const storage = new RecoverableBatchStorage({
    getAllKeys: () => [...values.keys()],
    getString: k => values.get(k),
    set: (k, v) => {
      values.set(k, v);
    },
  });
  const store = new SearchSubscriptionStore(storage);
  const item = store.add(query, first, 4, t);
  markChapterRead(storage, page, t);
  return { storage, store, item };
}
test('旧版远端缺少两类字段时保留本地，导出源端 JSON 字符串，无本地检查标记', () => {
  const { storage } = setup(),
    snapshot = snapshotExpandedReaderSync(storage);
  const changes = planExpandedReaderSync(snapshot, preview({}), clock);
  assert.equal(changes.length, 0);
  const payload = materializeReaderPayload(snapshot, changes);
  assert.equal(payload.readChapters[0].uniqueKey, 'p:c:a');
  const sub = payload.searchSubscriptions[0];
  assert.deepEqual(JSON.parse(sub.externJson), query.extern);
  assert.deepEqual(JSON.parse(sub.cover), first.cover);
  assert.ok(!('lastCheckFailed' in sub) && !('id' in sub));
});
test('订阅墓碑和已读章节按微秒合并，保留另一章并使旧请求失效', () => {
  const { storage, store, item } = setup(),
    snapshot = snapshotExpandedReaderSync(storage);
  const payload = materializeReaderPayload(snapshot, []);
  const cloud = {
    searchSubscriptions: [
      { ...payload.searchSubscriptions[0], deleted: true, updatedAt: newer },
    ],
    readChapters: [
      { ...payload.readChapters[0], chapterTitle: 'remote', updatedAt: newer },
      { ...payload.readChapters[0], chapterId: 'b', uniqueKey: 'p:c:b' },
    ],
  };
  const changes = planExpandedReaderSync(snapshot, preview(cloud), clock);
  const merged = materializeReaderPayload(snapshot, changes);
  assert.equal(merged.readChapters.length, 2);
  assert.equal(merged.readChapters[0].chapterTitle, 'remote');
  assert.equal(merged.searchSubscriptions[0].deleted, true);
  commitExpandedReaderSync(storage, snapshot, changes);
  assert.throws(() => store.remove(item), /已同步/);
  assert.equal(new SearchSubscriptionStore(storage).list().length, 0);
  const next = snapshotExpandedReaderSync(storage);
  assert.deepEqual(planExpandedReaderSync(next, preview(cloud), clock), []);
});
test('同时间保留本地，坏记录拒绝合并，准备后新增已读章节使快照失效', () => {
  const { storage } = setup(),
    snapshot = snapshotExpandedReaderSync(storage);
  const payload = materializeReaderPayload(snapshot, []);
  assert.deepEqual(
    planExpandedReaderSync(
      snapshot,
      preview({
        searchSubscriptions: [
          { ...payload.searchSubscriptions[0], deleted: true },
        ],
      }),
      clock,
    ),
    [],
  );
  assert.throws(
    () =>
      planExpandedReaderSync(
        snapshot,
        preview({
          readChapters: [{ ...payload.readChapters[0], uniqueKey: 'x' }],
        }),
        clock,
      ),
    /身份无效/,
  );
  assert.throws(() =>
    planExpandedReaderSync(
      snapshot,
      preview({
        searchSubscriptions: [
          { ...payload.searchSubscriptions[0], externJson: '[' },
        ],
      }),
      clock,
    ),
  );
  markChapterRead(storage, { ...page, chapterId: 'b' }, newer);
  assert.throws(
    () => commitExpandedReaderSync(storage, snapshot, []),
    /快照已变化/,
  );
});
