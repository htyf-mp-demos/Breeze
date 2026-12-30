import {
  captureDownloads,
  stageDownloads,
  exportDownloads,
} from './offlineBackup';
import type { DownloadSwap } from './downloadSwap';
import type { openDownloadZip } from './downloadZip';
import type { DownloadQueue } from '../reader/downloadQueue';
import { type Buffer } from 'buffer';
import { validSearchBookmark } from '../plugin/searchBookmarkStore';
import {
  snapshotExpandedReaderSync,
  planExpandedReaderSync,
} from '../sync/planExpandedReaderSync';
import { materializeReaderPayload } from '../sync/materializeReaderPayload';
import { parseSyncFolder, parseSyncLink } from '../sync/folderLinkMerge';
import { validateFolderLinkForCommit } from '../sync/validateFolderLinkPlan';
import type {
  RecoverableBatchStorage,
  RestoreChange,
  BatchStorage,
} from '../sync/recoverableBatch';
import { decodeReaderZip, encodeReaderZip } from './readerZip';

import { captureSources, exportSources, stageSources } from './pluginBackup';
import {
  captureGlobalSettings,
  exportGlobalSettings,
  restoreGlobalSettings,
} from './globalBackup';
const bookmarks = 'search:bookmarks:v1',
  shelf = 'reader:sync:folder-links:v1';
type Row = Record<string, unknown>;
function object(v: unknown): Row {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    throw Error('Invalid backup record');
  return v as Row;
}
function records(v: unknown) {
  if (!Array.isArray(v)) throw Error('Missing backup table');
  return v.map(object);
}
function checkedBookmark(v: unknown) {
  if (!validSearchBookmark(v) || !v.uniqueKey || !v.source || !v.anchorComicId)
    throw Error('Invalid bookmark');
  return v;
}
function date(v: unknown) {
  if (typeof v !== 'string' || !Number.isFinite(Date.parse(v)))
    throw Error('Invalid date');
  return Date.parse(v);
}
export function exportReaderBackup(
  storage: BatchStorage,
  includeSources = false,
  includeSettings = false,
  includeDownloads = false,
) {
  const snapshot = snapshotExpandedReaderSync(storage);
  const p = materializeReaderPayload(snapshot, []);
  const searchBookmark = records(
    JSON.parse(storage.getString(bookmarks) ?? '[]'),
  ).map(row => {
    const { extern, anchorCover, createdAt, updatedAt, ...rest } =
      checkedBookmark(row);
    return {
      ...rest,
      externJson: JSON.stringify(extern),
      anchorCover: JSON.stringify(anchorCover),
      createdAt: new Date(createdAt).toISOString(),
      updatedAt: new Date(updatedAt).toISOString(),
    };
  });
  return encodeReaderZip(
    {
      version: '3.1.5',
      scope: includeSettings
        ? 'reader-v3'
        : includeSources
          ? 'reader-v2'
          : 'reader-v1',
      ...(includeSettings ? { includeSources } : {}),
      includeDownloads,
      exportedAt: new Date().toISOString(),
    },
    {
      unifiedComicFavorite: p.favorites,
      unifiedComicHistory: p.histories,
      comicFollow: p.follows,
      comicReadPreference: p.readPreferences,
      comicFolder: includeDownloads ? snapshot.folders : p.folders,
      comicLink: includeDownloads ? snapshot.links : p.links,
      ...(includeDownloads
        ? { unifiedComicDownload: exportDownloads(storage) }
        : {}),
      comicReadChapter: p.readChapters,
      searchSubscription: p.searchSubscriptions,
      searchBookmark,
      ...(includeSources ? exportSources(storage) : {}),
      ...(includeSettings
        ? { userSetting: exportGlobalSettings(storage) }
        : {}),
    },
  );
}
function capture(
  storage: BatchStorage,
  includeSources: boolean,
  includeSettings: boolean,
  downloads: boolean,
) {
  const snapshot = snapshotExpandedReaderSync(storage);
  const raw = new Map([
    ...snapshot.reader.comics.raw,
    ...snapshot.reader.preferences.raw,
    ...snapshot.extras.raw,
    ...(includeSources ? captureSources(storage) : []),
    ...(includeSettings ? captureGlobalSettings(storage) : []),
    ...(downloads ? captureDownloads(storage) : []),
  ]);
  for (const key of [bookmarks, shelf, 'reader:sync:follows:v1']) {
    const value = storage.getString(key);
    if (value !== undefined) raw.set(key, value);
  }
  return { snapshot, raw };
}
export function prepareReaderRestore(
  storage: RecoverableBatchStorage,
  zip: Buffer | Awaited<ReturnType<typeof openDownloadZip>>,
  restoreSources = false,
  restoreSettings = false,
  queue?: DownloadQueue,
  files?: { swap: DownloadSwap; id: string; idle: () => boolean },
) {
  const archive = 'copyAsset' in zip ? zip : null;
  const decoded = 'copyAsset' in zip ? zip : decodeReaderZip(zip),
    config = object(decoded.config),
    data = object(decoded.data);
  if (
    typeof config.includeDownloads !== 'boolean' ||
    typeof config.version !== 'string' ||
    !/^3\.\d{1,3}\.\d{1,3}(?:\+\d{1,10})?$/.test(config.version) ||
    (decoded.reader &&
      config.scope !== 'reader-v1' &&
      config.scope !== 'reader-v2' &&
      config.scope !== 'reader-v3')
  )
    throw Error('Unsupported backup');
  const exportedAt = date(config.exportedAt);
  const downloads = config.includeDownloads
    ? stageDownloads(data.unifiedComicDownload)
    : null;
  const images = downloads && archive?.withLegacy(downloads.aliases);
  if (downloads) {
    if (!images || !queue || !files) throw Error('Downloads unavailable');
    for (const name of downloads.assets)
      if (!images.has(name)) throw Error('Missing download image');
  }
  const latest = decoded.reader && config.scope === 'reader-v3';
  if (latest && typeof config.includeSources !== 'boolean')
    throw Error('Missing backup scope');
  const global =
    restoreSettings && (!decoded.reader || latest)
      ? restoreGlobalSettings(data.userSetting)
      : null;
  if (latest && restoreSettings && !global) throw Error('Missing settings');
  const sources =
    restoreSources &&
    (!decoded.reader ||
      config.scope === 'reader-v2' ||
      (latest && config.includeSources))
      ? stageSources(data)
      : null;
  const { snapshot, raw: before } = capture(
    storage,
    !!sources,
    !!global,
    !!downloads,
  );
  const raw = {
    version: 'v1',
    favorites: records(data.unifiedComicFavorite),
    histories: records(data.unifiedComicHistory),
    follows: records(data.comicFollow),
    readPreferences: records(data.comicReadPreference),
    searchSubscriptions: records(data.searchSubscription),
    readChapters: records(data.comicReadChapter),
  };
  const list = records(data.searchBookmark).map(row => {
    const { externJson, anchorCover, createdAt, updatedAt, ...rest } = row;
    return checkedBookmark({
      ...rest,
      extern: JSON.parse(String(externJson)),
      anchorCover: JSON.parse(String(anchorCover)),
      createdAt: date(createdAt),
      updatedAt: date(updatedAt),
    });
  });
  if (new Set(list.map(item => item.uniqueKey)).size !== list.length)
    throw Error('Duplicate bookmark');
  const folders = [
    ...snapshot.folders.filter(f => !downloads && f.typeData === 'download'),
    ...records(data.comicFolder)
      .filter(f => downloads || f.typeData !== 'download')
      .map(parseSyncFolder),
  ];
  const links = [
    ...snapshot.links.filter(l => !downloads && l.typeData === 'download'),
    ...records(data.comicLink)
      .filter(l => downloads || l.typeData !== 'download')
      .map(parseSyncLink),
  ];
  validateFolderLinkForCommit(folders, links);
  // Build against an empty store so newer local records cannot silently win.
  const next = new Map<string, string>();
  const stage = {
    getAllKeys: () => [...next.keys()],
    getString: (k: string) => next.get(k),
    set: (k: string, v: string) => {
      next.set(k, v);
    },
  };
  const plan = planExpandedReaderSync(
    snapshotExpandedReaderSync(stage),
    {
      raw,
      histories: [],
      favorites: [],
      readPreferences: [],
      path: 'objectbox.json',
    },
    {
      deviceId: 'backup',
      mergeNow: exportedAt,
      conflictNow: exportedAt,
      folderNow: exportedAt,
      linkNow: exportedAt,
      newSyncId: () => {
        throw Error('Missing ID');
      },
    },
  );
  for (const item of plan) {
    if (next.has(item.key)) throw Error('Repeated key');
    next.set(item.key, item.value);
  }
  if (list.length) next.set(bookmarks, JSON.stringify(list));
  if (folders.length || links.length)
    next.set(shelf, JSON.stringify({ version: 1, folders, links }));
  const staged = materializeReaderPayload(
    snapshotExpandedReaderSync(stage),
    [],
  );
  for (const key of [
    'favorites',
    'histories',
    'readPreferences',
    'follows',
    'searchSubscriptions',
    'readChapters',
  ] as const) {
    if (staged[key].length !== raw[key].length)
      throw Error('Incomplete restoration');
  }
  if (sources) for (const [key, value] of sources.values) next.set(key, value);
  if (global) for (const [key, value] of global) next.set(key, value);
  if (downloads)
    for (const [key, value] of downloads.records) next.set(key, value);
  const reset = queue?.prepareBackupReset();
  let verified = !sources;
  const changes: RestoreChange[] = [];
  for (const key of new Set([...before.keys(), ...next.keys()])) {
    const expected = before.get(key) ?? null,
      value = next.get(key) ?? null;
    if (value !== expected) changes.push({ key, expected, value });
  }
  return {
    exportedAt,
    version: config.version,
    settings: !!global,
    pendingTasks: reset?.count ?? 0,
    downloads: downloads
      ? { count: downloads.records.size, files: downloads.assets.size }
      : null,
    sources: sources
      ? { count: sources.count, enabled: sources.enabled }
      : null,
    favorites: raw.favorites.length,
    histories: raw.histories.length,
    async verifySources(inspect: (bundle: string) => Promise<unknown>) {
      if (sources) await sources.verify(inspect);
      verified = true;
    },
    commit(
      isCurrent: () => boolean = () => true,
      progress?: (done: number, total: number) => void,
    ) {
      if (!verified) throw Error('Source verification required');
      const validate = (checkFiles = true) => {
        if (!isCurrent() || (checkFiles && downloads && !files?.idle()))
          throw Error('Import cancelled');
        const current = capture(storage, !!sources, !!global, !!downloads).raw;
        if (
          current.size !== before.size ||
          [...before].some(([key, value]) => current.get(key) !== value)
        )
          throw Error('Local records changed');
      };
      validate(false);
      if (!reset) return storage.commitRestore(changes);
      return reset.apply(queueChange => {
        validate();
        const commit = (marker?: RestoreChange) => {
          const transaction = [
            ...changes,
            queueChange,
            ...(marker ? [marker] : []),
          ];
          try {
            storage.commitRestore(transaction);
          } catch (error) {
            // A single interrupted write may have left a replayable journal.
            storage.recover();
            if (
              transaction.some(
                c => (storage.getString(c.key) ?? null) !== c.value,
              )
            )
              throw error;
          }
        };
        if (downloads && files && images)
          return files.swap.apply(
            files.id,
            images,
            downloads.assets,
            validate,
            commit,
            progress,
          );
        return commit();
      });
    },
  };
}
