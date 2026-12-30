import {defaultSeed,isSeed,seedKey,blackKey} from '../ui/themeColor';
import type { BatchStorage } from '../sync/recoverableBatch';
import {
  sourcePreferenceToTarget,
  targetPreferenceToSource,
} from '../sync/readerPreferenceCodec';
import type { ComicPreference } from '../reader/comicPreference';
import { defaultDisplaySettings } from '../reader/displaySettings';
import { defaultAutoReadSettings } from '../reader/autoReadSettings';
import { defaultPreloadSettings } from '../reader/preloadSettings';
import { defaultReaderInfoSettings } from '../reader/readerInfoSettings';
import { defaultEinkSettings } from '../reader/einkRefresh';
import { detailActions } from '../settings/detailActions';
import { cacheLimits } from './cacheManager';

type Row = Record<string, unknown>;
function object(v: unknown): Row {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    throw Error('Invalid settings object');
  return v as Row;
}
function checked<T>(
  value: unknown,
  fallback: T,
  allowed?: readonly unknown[],
): T {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== typeof fallback || (allowed && !allowed.includes(value)))
    throw Error('Invalid setting');
  return value as T;
}
const scalar: [string, string, string | number | boolean, unknown[]?][] = [
  [
    'themeMode',
    'appearance:themeMode:v1',
    'system',
    ['system', 'dark', 'light'],
  ],
  ['isAMOLED',blackKey,true],
  ['seedColor',seedKey,defaultSeed],
  ['showPluginHome', 'appearance:tab:home', true],
  ['showPluginCloudFavorite', 'appearance:tab:cloud', true],
  ['useLegacyNavigationBar', 'appearance:legacyNavigation', false],
  ['showSearchBookmark', 'appearance:showSearchBookmark:v1', true],
  ['showSearchSubscription', 'appearance:showSearchSubscription:v1', true],
  ['welcomePageNum', 'behavior:welcomePageNum', 0, [0, 1, 2, 3, 4]],
  ['autoFollowOnCollect', 'behavior:autoFollowOnCollect:v1', false],
  [
    'autoCloudCollectOnLocalFavorite',
    'behavior:autoCloudCollectOnLocalFavorite:v1',
    false,
  ],
  ['clickCoverToStartReading', 'behavior:clickCoverToRead:v1', false],
  ['leftHandModeEnabled', 'reader:leftHandMode', false],
  ['retryDownloadUntilSuccess', 'reader:retryDownloadUntilSuccess', true],
  [
    'searchBookmarkProbePages',
    'search:bookmarkProbePages:v1',
    3,
    [0, 1, 2, 3, 5],
  ],
  ['bookshelfSetting.detailLayout', 'bookshelf:detailLayout', false],
  ['bookshelfSetting.showFavoriteBadge', 'bookshelf:showFavoriteBadge', true],
  ['bookshelfSetting.reverseChapters', 'bookshelf:reverseChapters', false],
];
for (const mode of ['favorite', 'history', 'download']) {
  const cap = mode[0].toUpperCase() + mode.slice(1);
  scalar.push(
    [
      'bookshelfSetting.remember' + cap + 'Sort',
      'bookshelf:' + mode + ':remember',
      false,
    ],
    [
      'bookshelfSetting.' + mode + 'Sort',
      'bookshelf:' + mode + ':sort',
      'dd',
      mode === 'history' ? ['dd', 'da'] : ['dd', 'da', 'vd', 'va'],
    ],
  );
}
for (const action of detailActions)
  scalar.push([
    'comicDetailSetting.show' + action + 'Action',
    'appearance:comicDetail:show' + action + 'Action',
    true,
  ]);
const homes = ['favorites', 'history', 'downloads'];
const readerDefaults: ComicPreference = {
  mode: 'column',
  double: false,
  leadingBlank: false,
  doublePageSeamless: false,
  showChapterTransitionCard: true,
  tapMode: 'rightHand',
  tapInColumn: false,
  doubleTapMode: 'off',
  showStatusBar: false,
  autoDoubleLandscape: false,
  notchAdaptation: true,
  display: defaultDisplaySettings,
  auto: defaultAutoReadSettings,
  info: defaultReaderInfoSettings,
  preload: defaultPreloadSettings,
};
const defaultRead = targetPreferenceToSource(readerDefaults);
function readerKey(field: string, value: unknown) {
  return (
    'reader:' +
    (field === 'doubleTapMode'
      ? 'doubleTap'
      : typeof value === 'object'
        ? field + 'Settings:v1'
        : field)
  );
}
const lists = [
  ['maskedKeywords', 'search:maskedKeywords:v1'],
  ['searchHistory', 'search:history:v1'],
];
const lang = 'appearance:language:v1',
  home = 'bookshelf:home',
  orientation = 'reader:orientation',
  eink = 'reader:einkSettings:v1',
  cache = 'reader:cacheSetting:v1';
const defaults = { cacheSizeLimit: 2 ** 30, autoCleanCache: true };
function strings(v: unknown) {
  if (!Array.isArray(v) || v.some(x => typeof x !== 'string'))
    throw Error('Invalid search settings');
  return v;
}
function group(data: Row, path: string) {
  const [section, leaf] = path.split('.');
  return {
    row: leaf ? object((data[section] ??= {})) : data,
    field: leaf ?? section,
  };
}
// Only keys implemented by this app can participate in restore. Never replay raw MMKV keys.
export function stageGlobalSettings(value: unknown) {
  const data = { ...object(value) },
    next = new Map<string, string>();
  for (const [path, key, fallback, allowed] of scalar) {
    const { row, field } = group(data, path);
    const value=checked(row[field], fallback, allowed);
    if(key===seedKey&&!isSeed(value))throw Error('Invalid seed color');
    next.set(key, String(value));
  }
  const shelf = object(data.bookshelfSetting);
  for (const scope of ['favorite', 'download']) {
    const cap = scope === 'favorite' ? 'Favorite' : 'Download';
    const hide = checked(shelf['hide' + cap + 'Folders'], false);
    const hideChildren = checked(shelf['hide' + cap + 'FolderComics'], false);
    next.set(
      'bookshelf:' + scope + ':display',
      hide ? (hideChildren ? 'root' : 'flat') : 'tree',
    );
  }
  const locale = checked(data.locale, 'zh_CN', ['zh_CN', 'en_US']);
  next.set(lang, checked(data.localeFollowsSystem, true) ? 'system' : locale);
  next.set(
    home,
    homes[checked(object(data.bookshelfSetting).homePageIndex, 0, [0, 1, 2])],
  );
  for (const [field, key] of lists)
    next.set(key, JSON.stringify(strings(data[field] ?? [])));
  const read = object(data.readSetting ?? {});
  const { preference, unmapped } = sourcePreferenceToTarget({
    ...defaultRead,
    ...read,
  });
  if (
    Object.keys(defaultRead).some(k =>
      Object.prototype.hasOwnProperty.call(unmapped, k),
    )
  )
    throw Error('Invalid reader setting');
  next.set(
    orientation,
    checked(read.landscapeReader, false) ? 'landscape' : 'portrait',
  );
  for (const [k, v] of Object.entries(preference))
    next.set(
      readerKey(k, v),
      typeof v === 'object' ? JSON.stringify(v) : String(v),
    );
  const e = object(data.eInkSetting ?? {}),
    settings: Row = {};
  for (const [field, fallback] of Object.entries(defaultEinkSettings)) {
    const source =
      field === 'autoRefreshTurns' ? 'autoRefreshEveryNTurns' : field;
    settings[field] = checked(
      e[source],
      fallback,
      field === 'refreshMode' ? ['none', 'whiteFlash', 'fullFlash'] : undefined,
    );
  }
  const turns = Number(settings.autoRefreshTurns);
  if (!Number.isInteger(turns) || turns < 0 || turns > 50)
    throw Error('Invalid refresh interval');
  next.set(eink, JSON.stringify(settings));
  const c = object(data.cacheSetting ?? {});
  next.set(
    cache,
    JSON.stringify({
      cacheSizeLimit: checked(
        c.cacheSizeLimit,
        defaults.cacheSizeLimit,
        cacheLimits,
      ),
      autoCleanCache: checked(c.autoCleanCache, true),
    }),
  );
  return next;
}
export function captureGlobalSettings(storage: BatchStorage) {
  const raw = new Map<string, string>();
  for (const key of stageGlobalSettings({}).keys()) {
    const value = storage.getString(key);
    if (value !== undefined) raw.set(key, value);
  }
  return raw;
}
export function exportGlobalSettings(storage: BatchStorage) {
  const data: Row = {};
  const get = (key: string, fallback: unknown) => {
    const value = storage.getString(key);
    return value === undefined
      ? fallback
      : typeof fallback === 'string'
        ? value
        : JSON.parse(value);
  };
  for (const [path, key, fallback] of scalar) {
    const { row, field } = group(data, path);
    row[field] = get(key, fallback);
  }
  const shelf = object(data.bookshelfSetting);
  for (const scope of ['favorite', 'download']) {
    const cap = scope === 'favorite' ? 'Favorite' : 'Download';
    const mode = checked(
      get('bookshelf:' + scope + ':display', 'tree'),
      'tree' as string,
      ['tree', 'flat', 'root'],
    );
    shelf['hide' + cap + 'Folders'] = mode !== 'tree';
    shelf['hide' + cap + 'FolderComics'] = mode === 'root';
  }
  const language = get(lang, 'system');
  data.localeFollowsSystem = language === 'system';
  data.locale = language === 'system' ? 'zh_CN' : language;
  object(data.bookshelfSetting).homePageIndex = homes.indexOf(
    get(home, 'favorites'),
  );
  for (const [field, key] of lists) data[field] = get(key, []);
  const pref: Row = {};
  for (const [field, value] of Object.entries(readerDefaults)) {
    const local = get(readerKey(field, value), value);
    pref[field] =
      typeof value === 'object' ? { ...value, ...object(local) } : local;
  }
  data.readSetting = {
    ...targetPreferenceToSource(pref as ComicPreference),
    landscapeReader: get(orientation, 'portrait') === 'landscape',
  };
  const e = object(get(eink, {})),
    ink: Row = {};
  for (const [key, fallback] of Object.entries(defaultEinkSettings))
    ink[key === 'autoRefreshTurns' ? 'autoRefreshEveryNTurns' : key] =
      e[key] ?? fallback;
  data.eInkSetting = ink;
  const c = object(get(cache, {}));
  data.cacheSetting = {
    cacheSizeLimit: c.cacheSizeLimit ?? defaults.cacheSizeLimit,
    autoCleanCache: c.autoCleanCache ?? true,
  };
  stageGlobalSettings(data);
  return [{ globalSettingData: JSON.stringify(data) }];
}
export function restoreGlobalSettings(rows: unknown) {
  if (rows === undefined || rows === null) return null;
  if (!Array.isArray(rows) || rows.length > 1)
    throw Error('Invalid user setting table');
  if (!rows.length) return null;
  const text = object(rows[0]).globalSettingData;
  if (text == null || text === '') return null;
  if (typeof text !== 'string') throw Error('Invalid global settings');
  return stageGlobalSettings(JSON.parse(text));
}
