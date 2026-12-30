import React, { useEffect, useMemo, useRef, useState } from 'react';
import QuickCrypto from 'react-native-quick-crypto';
import type { ComicPluginRuntime } from './unifiedComicPlugin';
import type { StringStorage } from './configRoutes';
import { SearchSubscriptionStore } from './searchSubscriptionStore';
import {
  subscriptionQuery,
  acknowledgeSearchPage,
  type SearchSubscription,
  type FirstComic,
} from './searchSubscription';
import {
  SubscriptionClient,
  subscriptionFirstComic,
} from './subscriptionClient';
import { SearchSubscriptionReminder } from './SearchSubscriptionReminder';
import type { searchOnlineComics } from '../reader/onlineComic';

export function useSearchSubscriptions({
  storage,
  revision = 0,
  enabled,
  source,
  keyword,
  extern,
  results,
  words,
  plugin,
  dark,
  english,
  notify,
  fail,
  run,
}: {
  storage: StringStorage;
  revision?: number;
  enabled: boolean;
  source: string;
  keyword: string;
  extern: Record<string, unknown>;
  results: Awaited<ReturnType<typeof searchOnlineComics>> | null;
  words: readonly string[];
  plugin: ComicPluginRuntime | null;
  dark: boolean;
  english: boolean;
  notify: (text: string) => void;
  fail: (text: string) => void;
  run: (task: (current: () => boolean) => Promise<void>) => Promise<void>;
}) {
  const state = useMemo(() => {
    try {
      return { store: new SearchSubscriptionStore(storage) };
    } catch (error) {
      return { error: String(error) };
    }
  }, [storage, revision]);
  const store = state.store;
  const [items, setItems] = useState(() => store?.list() ?? []);
  const refresh = () => setItems(store?.list() ?? []);
  useEffect(() => {
    refresh();
  }, [store]);
  const query = useMemo(
    () =>
      enabled && results
        ? subscriptionQuery({ source, keyword, extern }, text =>
            QuickCrypto.createHash('sha256').update(text).digest('hex'),
          )
        : null,
    [enabled, !!results, source, keyword, extern],
  );
  const [prompt, setPrompt] = useState<{
    key: string;
    first: FirstComic;
  } | null>(null);
  const activeKey = query?.uniqueKey;
  const active = useRef(activeKey);
  active.current = activeKey;
  useEffect(() => {
    setPrompt(null);
  }, [activeKey]);
  const existing = query ? store?.get(query.uniqueKey) : undefined;
  useEffect(() => {
    if (!store || !plugin || !existing || !results || results.paging.page !== 1)
      return;
    const first = subscriptionFirstComic(results.items, words);
    if (!first) return;
    let alive = true;
    const current = () =>
      alive &&
      active.current === existing.uniqueKey &&
      store.get(existing.uniqueKey) === existing;
    const sync = async () => {
      const count =
        first.id !== existing.detectedFirstComicId ||
        existing.detectedFirstChapterCount <= 0
          ? await new SubscriptionClient(plugin, current).chapterCount(first.id)
          : null;
      if (!current()) return;
      const next = acknowledgeSearchPage(
        existing,
        first,
        count,
        new Date().toISOString(),
      );
      if (next !== existing && store.replace(existing, next)) refresh();
    };
    void sync().catch(error => {
      if (current()) fail(String(error));
    });
    return () => {
      alive = false;
    };
  }, [store, plugin, activeKey, results, words]);
  function toggle() {
    if (!store) {
      fail(state.error || '');
      return;
    }
    if (!query || !plugin) {
      fail(
        english
          ? 'This search has no source or filters'
          : '当前搜索缺少图源或条件，无法订阅',
      );
      return;
    }
    if (existing) {
      try {
        if (store.remove(existing)) {
          refresh();
          notify(english ? 'Unsubscribed' : '已取消订阅');
        }
      } catch (e) {
        fail(String(e));
      }
      return;
    }
    const start = (first: FirstComic | null) => {
      if (!first) {
        fail(
          english
            ? 'No comic on page 1. Adjust the filters first.'
            : '第 1 页没有可订阅的漫画，请先调整筛选条件',
        );
        return;
      }
      setPrompt({ key: query.uniqueKey, first });
    };
    if (results?.paging.page === 1) {
      start(subscriptionFirstComic(results.items, words));
      return;
    }
    void run(async current => {
      const first = await new SubscriptionClient(plugin, current).firstPage(
        query,
        words,
      );
      if (current() && active.current === query.uniqueKey) start(first);
    });
  }
  function confirm() {
    setPrompt(null);
    if (
      !store ||
      !query ||
      !plugin ||
      !prompt ||
      prompt.key !== query.uniqueKey
    )
      return;
    const first = prompt.first;
    void run(async current => {
      const valid = () => current() && active.current === query.uniqueKey;
      const count = await new SubscriptionClient(plugin, valid).chapterCount(
        first.id,
      );
      if (!valid()) return;
      store.add(query, first, count);
      refresh();
      notify(
        count === null
          ? english
            ? 'Chapter info unavailable, subscribed with 0 chapters'
            : '章节信息获取失败，已按 0 话订阅'
          : english
            ? 'Subscribed to this search'
            : '已订阅此搜索',
      );
    });
  }
  const reminder =
    prompt && prompt.key === activeKey ? (
      <SearchSubscriptionReminder
        storage={storage}
        dark={dark}
        english={english}
        onConfirm={confirm}
        onCancel={() => setPrompt(null)}
      />
    ) : null;
  return {
    store,
    items,
    refresh,
    toggle,
    reminder,
    subscribed: !!existing,
    error: state.error,
  };
}
