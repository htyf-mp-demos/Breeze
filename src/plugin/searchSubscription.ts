export type SearchQuery = {
  source: string;
  keyword: string;
  extern: Record<string, unknown>;
};
export type FirstComic = {
  id: string;
  title: string;
  cover: Record<string, unknown>;
};
export type SearchSubscription = SearchQuery & {
  uniqueKey: string;
  lastFirstComicId: string;
  lastFirstComicTitle: string;
  lastFirstChapterCount: number;
  detectedFirstComicId: string;
  detectedFirstComicTitle: string;
  detectedFirstChapterCount: number;
  cover: FirstComic['cover'];
  hasUpdate: boolean;
  lastCheckFailed: boolean;
  deleted: boolean;
  updateTime: string;
  updatedAt: string;
  createdAt: string;
  schemaVersion: 1;
};

// Encode keys explicitly: JSON.stringify(object) otherwise reorders integer-like keys.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return (
      '{' +
      Object.keys(record)
        .sort()
        .map(key => JSON.stringify(key) + ':' + canonical(record[key]))
        .join(',') +
      '}'
    );
  }
  return JSON.stringify(value);
}
export function subscriptionQuery(
  input: SearchQuery,
  sha256: (text: string) => string,
) {
  const source = input.source.trim(),
    keyword = input.keyword.trim();
  const extern = JSON.parse(JSON.stringify(input.extern)) as Record<
    string,
    unknown
  >;
  delete extern.page;
  if (!source || (!keyword && !Object.keys(extern).length)) return null;
  const uniqueKey =
    'sub:' +
    source +
    ':' +
    sha256(source + '\0' + keyword + '\0' + canonical(extern));
  return { source, keyword, extern, uniqueKey };
}
function detected(first: FirstComic, count: number) {
  return {
    detectedFirstComicId: first.id.trim(),
    detectedFirstComicTitle: first.title,
    detectedFirstChapterCount: count,
  };
}
function seen(first: FirstComic, count: number) {
  return {
    lastFirstComicId: first.id.trim(),
    lastFirstComicTitle: first.title,
    lastFirstChapterCount: count,
  };
}
export function subscribeSearch(
  query: SearchQuery & { uniqueKey: string },
  first: FirstComic,
  chapters: number | null,
  now: string,
  previous?: SearchSubscription,
): SearchSubscription {
  const count = Math.max(0, chapters ?? 0);
  return {
    ...query,
    ...seen(first, count),
    ...detected(first, count),
    cover: first.cover,
    hasUpdate: false,
    lastCheckFailed: false,
    deleted: false,
    updateTime: now,
    updatedAt: now,
    createdAt: previous?.createdAt ?? now,
    schemaVersion: 1,
  };
}
function sameFirst(item: SearchSubscription, first: FirstComic) {
  return (
    item.lastFirstComicId === first.id.trim() &&
    item.lastFirstComicTitle === first.title
  );
}
export function checkSubscription(
  item: SearchSubscription,
  first: FirstComic | null,
  chapters: number | null,
  now: string,
) {
  const checked = { ...item, updatedAt: now, updateTime: now };
  if (!first || (sameFirst(item, first) && chapters === null)) {
    return {
      subscription: { ...checked, lastCheckFailed: true },
      newlyUpdated: false,
    };
  }
  const hasUpdate =
    !sameFirst(item, first) || (chapters ?? 0) > item.lastFirstChapterCount;
  return {
    subscription: {
      ...checked,
      ...detected(first, chapters ?? 0),
      cover: first.cover,
      hasUpdate,
      lastCheckFailed: false,
    },
    newlyUpdated: hasUpdate && !item.hasUpdate,
  };
}
export function acknowledgeSearchPage(
  item: SearchSubscription,
  first: FirstComic | null,
  chapters: number | null,
  now: string,
) {
  if (item.deleted || !first) return item;
  const known =
    chapters !== null && chapters > 0
      ? chapters
      : first.id.trim() === item.detectedFirstComicId &&
          item.detectedFirstChapterCount > 0
        ? item.detectedFirstChapterCount
        : null;
  const count = known ?? item.lastFirstChapterCount;
  if (
    sameFirst(item, first) &&
    count === item.lastFirstChapterCount &&
    !item.hasUpdate &&
    !item.lastCheckFailed
  )
    return item;
  return {
    ...item,
    ...seen(first, count),
    ...(known === null ? {} : detected(first, count)),
    cover: first.cover,
    hasUpdate: false,
    lastCheckFailed: false,
    updatedAt: now,
  };
}
export function markSubscriptionRead(item: SearchSubscription, now: string) {
  if (item.deleted) return item;
  const found = !!item.detectedFirstComicId.trim();
  const id = found ? item.detectedFirstComicId : item.lastFirstComicId;
  const title = found ? item.detectedFirstComicTitle : item.lastFirstComicTitle;
  const count = found
    ? Math.max(item.lastFirstChapterCount, item.detectedFirstChapterCount)
    : item.lastFirstChapterCount;
  if (
    !item.hasUpdate &&
    !item.lastCheckFailed &&
    id === item.lastFirstComicId &&
    title === item.lastFirstComicTitle &&
    count === item.lastFirstChapterCount
  )
    return item;
  return {
    ...item,
    lastFirstComicId: id,
    lastFirstComicTitle: title,
    lastFirstChapterCount: count,
    hasUpdate: false,
    lastCheckFailed: false,
    updatedAt: now,
  };
}
