import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SearchSubscriptionStore } from '../src/plugin/searchSubscriptionStore';
import { checkSubscription } from '../src/plugin/searchSubscription';
function fixture() {
  let value: string | undefined;
  const storage = {
    getString: () => value,
    set: (_key: string, text: string) => {
      value = text;
    },
  };
  const store = new SearchSubscriptionStore(storage);
  const query = {
    source: 'a',
    keyword: 'word',
    extern: {},
    uniqueKey: 'sub:a:test',
  };
  const first = { id: 'a', title: 'A', cover: {} };
  const item = store.add(query, first, 1, 'a');
  return { store, storage, item, query, first };
}
test('退订和重新订阅使旧检查失效，保留软删除与创建时间', () => {
  const { store, storage, item, query, first } = fixture();
  const old = checkSubscription(item, first, 2, 'b').subscription;
  store.remove(item, 'c');
  assert.equal(new SearchSubscriptionStore(storage).list().length, 0);
  assert.equal(store.replace(item, old), false);
  const restored = store.add(query, first, 2, 'd');
  assert.equal(restored.createdAt, 'a');
  assert.equal(store.replace(item, old), false);
  assert.equal(store.get(query.uniqueKey), restored);
});
test('失败状态仅在内存，未读状态重启后保留，全部已读对齐基线', () => {
  const { store, storage, item, query, first } = fixture();
  const updated = checkSubscription(item, first, 3, 'b').subscription;
  store.replace(item, updated);
  store.replace(
    updated,
    checkSubscription(updated, null, null, 'c').subscription,
  );
  assert.equal(store.get(query.uniqueKey)?.lastCheckFailed, true);
  const loaded = new SearchSubscriptionStore(storage);
  assert.equal(loaded.list()[0].lastCheckFailed, false);
  assert.equal(loaded.list()[0].hasUpdate, true);
  loaded.markAllRead('d');
  const saved = new SearchSubscriptionStore(storage).list()[0];
  assert.equal(saved.lastFirstChapterCount, 3);
  assert.equal(saved.hasUpdate, false);
});
test('写入失败保持现有列表', () => {
  const { store, storage, item } = fixture();
  storage.set = () => {
    throw Error('full');
  };
  assert.throws(() => store.remove(item), /full/);
  assert.equal(store.list()[0], item);
});
