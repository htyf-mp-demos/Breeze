import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  subscriptionQuery,
  subscribeSearch,
  checkSubscription,
  acknowledgeSearchPage,
  markSubscriptionRead,
} from '../src/plugin/searchSubscription';
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
const query = subscriptionQuery(
  {
    source: ' s ',
    keyword: ' 漫画 ',
    extern: { page: 3, sort: [{ 2: 'x', 10: 'y' }] },
  },
  hash,
)!;
const first = { id: 'a', title: 'A', cover: { url: 'a' } };
const next = { id: 'b', title: 'B', cover: { url: 'b' } };
const base = subscribeSearch(query, first, 8, 'a');
test('订阅键排除页码，递归按字典序编码，允许仅筛选项', () => {
  assert.equal(
    query.uniqueKey,
    'sub:s:' + hash('s\0漫画\0{"sort":[{"10":"y","2":"x"}]}'),
  );
  assert.equal(
    subscriptionQuery({ source: 's', keyword: ' ', extern: { page: 2 } }, hash),
    null,
  );
  assert.ok(
    subscriptionQuery({ source: 's', keyword: '', extern: { sort: 1 } }, hash),
  );
});
test('同一漫画只在章节增长时更新，重复巡检不重复提醒', () => {
  const hit = checkSubscription(base, first, 9, 'b');
  assert.equal(hit.newlyUpdated, true);
  assert.equal(hit.subscription.lastFirstChapterCount, 8);
  assert.equal(
    checkSubscription(hit.subscription, first, 9, 'c').newlyUpdated,
    false,
  );
  assert.equal(
    checkSubscription(hit.subscription, first, 7, 'd').subscription.hasUpdate,
    false,
  );
});
test('同标题换 ID 或同 ID 换标题时详情失败也标记更新', () => {
  for (const changed of [
    { ...first, id: 'b' },
    { ...first, title: 'B' },
  ]) {
    const hit = checkSubscription(base, changed, null, 'b');
    assert.equal(hit.newlyUpdated, true);
    assert.equal(hit.subscription.detectedFirstChapterCount, 0);
    assert.equal(hit.subscription.lastCheckFailed, false);
  }
});
test('空结果和原书详情失败均保留既有更新', () => {
  const hit = checkSubscription(base, next, 4, 'b').subscription;
  for (const comic of [null, first]) {
    const failed = checkSubscription(hit, comic, null, 'c').subscription;
    assert.equal(failed.hasUpdate, true);
    assert.equal(failed.detectedFirstComicId, 'b');
    assert.equal(failed.lastCheckFailed, true);
    assert.equal(failed.updateTime, 'c');
  }
});
test('查看第一页优先采用已检测章节数，未解析时保留巡检线索', () => {
  const hit = checkSubscription(base, next, 4, 'b').subscription;
  const read = acknowledgeSearchPage(hit, next, null, 'c');
  assert.equal(read.lastFirstChapterCount, 4);
  assert.equal(read.hasUpdate, false);
  assert.equal(acknowledgeSearchPage(read, next, null, 'd'), read);
  const other = acknowledgeSearchPage(hit, { ...first, id: 'c' }, null, 'd');
  assert.equal(other.detectedFirstComicId, 'b');
  assert.equal(other.lastFirstChapterCount, 8);
});
test('全部已读不回退章节数，复活订阅保留原创建时间', () => {
  const hit = checkSubscription(base, next, 3, 'b').subscription;
  const read = markSubscriptionRead(hit, 'c');
  assert.equal(read.lastFirstComicId, 'b');
  assert.equal(read.lastFirstChapterCount, 8);
  assert.equal(markSubscriptionRead(read, 'd'), read);
  const removed = { ...read, deleted: true };
  assert.equal(acknowledgeSearchPage(removed, first, 9, 'd'), removed);
  assert.equal(subscribeSearch(query, next, 3, 'e', removed).createdAt, 'a');
});
