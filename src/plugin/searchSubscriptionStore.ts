import type { StringStorage } from './configRoutes';
import {
  subscribeSearch,
  markSubscriptionRead,
  type SearchSubscription,
  type SearchQuery,
  type FirstComic,
} from './searchSubscription';

export const subscriptionStorageKey = 'search:subscriptions:v1';
const key = subscriptionStorageKey;
type SubscriptionKey = SearchQuery & { uniqueKey: string };
export class SearchSubscriptionStore {
  private records = new Map<string, SearchSubscription>();
  private expected?: string;
  constructor(private storage: StringStorage) {
    const raw = storage.getString(key);
    this.expected = raw;
    if (!raw) return;
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('搜索订阅记录格式错误');
    for (const item of data) {
      if (
        !item ||
        item.schemaVersion !== 1 ||
        typeof item.uniqueKey !== 'string' ||
        typeof item.source !== 'string' ||
        typeof item.keyword !== 'string' ||
        !item.extern ||
        typeof item.extern !== 'object'
      )
        throw new Error('无法读取搜索订阅记录');
      this.records.set(item.uniqueKey, { ...item, lastCheckFailed: false });
    }
  }
  private commit(changes: SearchSubscription[]) {
    if (!changes.length) return;
    if (this.storage.getString(key) !== this.expected)
      throw new Error('搜索订阅已同步，请重新操作');
    const next = new Map(this.records);
    for (const item of changes) next.set(item.uniqueKey, item);
    this.storage.set(
      key,
      JSON.stringify(
        Array.from(next.values(), ({ lastCheckFailed, ...item }) => item),
      ),
    );
    this.expected = this.storage.getString(key);
    this.records = next;
  }
  list() {
    return [...this.records.values()]
      .filter(item => !item.deleted)
      .sort(
        (a, b) =>
          Number(b.hasUpdate) - Number(a.hasUpdate) ||
          b.updateTime.localeCompare(a.updateTime) ||
          b.uniqueKey.localeCompare(a.uniqueKey),
      );
  }
  get(id: string) {
    const item = this.records.get(id);
    return item?.deleted ? undefined : item;
  }
  add(
    query: SubscriptionKey,
    first: FirstComic,
    count: number | null,
    now = new Date().toISOString(),
  ) {
    const item = subscribeSearch(
      query,
      first,
      count,
      now,
      this.records.get(query.uniqueKey),
    );
    this.commit([item]);
    return item;
  }
  // Only replace the same snapshot that was checked. Re-subscribing can reuse the key.
  replace(snapshot: SearchSubscription, next: SearchSubscription) {
    if (
      this.get(snapshot.uniqueKey) !== snapshot ||
      next.uniqueKey !== snapshot.uniqueKey
    )
      return false;
    if (snapshot !== next) this.commit([next]);
    return true;
  }
  remove(snapshot: SearchSubscription, now = new Date().toISOString()) {
    return this.replace(snapshot, {
      ...snapshot,
      deleted: true,
      updatedAt: now,
    });
  }
  markAllRead(now = new Date().toISOString()) {
    const changes: SearchSubscription[] = [];
    for (const item of this.list()) {
      const next = markSubscriptionRead(item, now);
      if (item !== next) changes.push(next);
    }
    this.commit(changes);
  }
}
