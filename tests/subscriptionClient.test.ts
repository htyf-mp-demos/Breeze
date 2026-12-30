import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SubscriptionClient } from '../src/plugin/subscriptionClient';
import { subscribeSearch } from '../src/plugin/searchSubscription';
const query = {
  source: 'a',
  keyword: 'word',
  extern: { sort: 'date' },
  uniqueKey: 'sub:a:test',
};
const item = subscribeSearch(query, { id: 'a', title: 'A', cover: {} }, 1, 'a');
test('从第一页剔除屏蔽词后再检查详情，详情三次失败仍保留换书更新', async () => {
  const waits: number[] = [];
  let details = 0;
  const client = new SubscriptionClient(
    {
      async call(path, args) {
        if (path === 'searchComic') {
          const request = args[0] as Record<string, unknown>;
          assert.equal(request.page, 1);
          assert.deepEqual(request.extern, query.extern);
          return {
            items: [
              { id: 'x', title: 'Hidden' },
              { id: 'b', title: 'new' },
            ],
          };
        }
        details++;
        throw Error('offline');
      },
    },
    () => true,
    async ms => {
      waits.push(ms);
    },
  );
  const result = await client.check(item, ['hidden']);
  assert.equal(result?.subscription.detectedFirstComicId, 'b');
  assert.equal(result?.newlyUpdated, true);
  assert.equal(details, 3);
  assert.deepEqual(waits, [1000, 1000]);
});
test('取消期间结束重试，不生成失败记录', async () => {
  let active = true,
    calls = 0;
  const client = new SubscriptionClient(
    {
      async call() {
        calls++;
        throw Error('offline');
      },
    },
    () => active,
    async () => {
      active = false;
    },
  );
  assert.equal(await client.check(item, []), null);
  assert.equal(calls, 1);
});
test('第一页重试耗尽返回失败记录，不调用详情', async () => {
  const paths: string[] = [];
  const client = new SubscriptionClient(
    {
      async call(path) {
        paths.push(path);
        throw Error('offline');
      },
    },
    () => true,
    async () => {},
  );
  const result = await client.check(item, []);
  assert.equal(result?.subscription.lastCheckFailed, true);
  assert.deepEqual(paths, ['searchComic', 'searchComic', 'searchComic']);
});
