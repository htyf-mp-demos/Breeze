import type { ComicPluginRuntime } from './unifiedComicPlugin';
import type {
  FirstComic,
  SearchQuery,
  SearchSubscription,
} from './searchSubscription';
import { checkSubscription } from './searchSubscription';
import {
  searchOnlineComics,
  getOnlineComicDetail,
} from '../reader/onlineComic';
import { filterMaskedComics } from './maskedKeywords';

export function subscriptionFirstComic(
  items: Awaited<ReturnType<typeof searchOnlineComics>>['items'],
  words: readonly string[],
): FirstComic | null {
  const first = filterMaskedComics(items, words)[0];
  if (!first) return null;
  const cover = first.data.cover;
  return {
    id: first.id.trim(),
    title: first.title,
    cover:
      cover && typeof cover === 'object' && !Array.isArray(cover)
        ? (cover as Record<string, unknown>)
        : {},
  };
}
export class SubscriptionClient {
  constructor(
    private plugin: ComicPluginRuntime,
    private current: () => boolean,
    private wait: (ms: number) => Promise<void> = ms =>
      new Promise(resolve => setTimeout(resolve, ms)),
  ) {}
  private async retry<T>(request: () => Promise<T>) {
    for (let attempt = 0; attempt < 3 && this.current(); attempt++) {
      try {
        const result = await request();
        return this.current() ? result : null;
      } catch {
        if (attempt < 2 && this.current()) await this.wait(1000);
      }
    }
    return null;
  }
  async firstPage(query: SearchQuery, words: readonly string[]) {
    const result = await this.retry(() =>
      searchOnlineComics(this.plugin, {
        keyword: query.keyword,
        page: 1,
        isSearchAggregate: false,
        extern: { ...query.extern },
      }),
    );
    return result ? subscriptionFirstComic(result.items, words) : null;
  }
  async chapterCount(id: string) {
    if (!id.trim()) return null;
    const detail = await this.retry(() =>
      getOnlineComicDetail(this.plugin, id.trim()),
    );
    return detail?.chapters.length ?? null;
  }
  async check(item: SearchSubscription, words: readonly string[]) {
    const first = await this.firstPage(item, words);
    const count = first ? await this.chapterCount(first.id) : null;
    if (!this.current()) return null;
    return checkSubscription(item, first, count, new Date().toISOString());
  }
}
