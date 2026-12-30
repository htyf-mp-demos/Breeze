import {
  exportReaderBackup,
  prepareReaderRestore,
} from '../src/storage/readerBackup';
import { decodeReaderZip, encodeReaderZip } from '../src/storage/readerZip';
import { RecoverableBatchStorage } from '../src/sync/recoverableBatch';
import {
  exportGlobalSettings,
  stageGlobalSettings,
  captureGlobalSettings,
} from '../src/storage/globalBackup';
import { readEinkSettings } from '../src/reader/einkRefresh';
import { readDisplaySettings } from '../src/reader/displaySettings';
import { readAutoReadSettings } from '../src/reader/autoReadSettings';
import { readReaderInfoSettings } from '../src/reader/readerInfoSettings';
import { readDetailActions } from '../src/settings/detailActions';
import { visibleTabs, startupTab } from '../src/settings/mainTabs';
import {
  readShelfHome,
  initialShelfSort,
} from '../src/reader/shelfSortSettings';

function store(map = new Map()) {
  return new RecoverableBatchStorage({
    getString: k => map.get(k),
    set: (k, v) => map.set(k, v),
    getAllKeys: () => [...map.keys()],
    remove: k => map.delete(k),
  });
}
const source = {
  themeMode: 'dark',
  locale: 'en_US',
  localeFollowsSystem: false,
  showPluginCloudFavorite: false,
  welcomePageNum: 1,
  autoFollowOnCollect: true,
  clickCoverToStartReading: true,
  showSearchSubscription: false,
  searchHistory: ['alpha', '漫画'],
  maskedKeywords: ['alpha'],
  bookshelfSetting: {
    rememberFavoriteSort: true,
    favoriteSort: 'va',
    homePageIndex: 2,
    reverseChapters: true,
    hideFavoriteFolders: true,
    hideFavoriteFolderComics: true,
    hideDownloadFolders: true,
    hideDownloadFolderComics: false,
  },
  comicDetailSetting: { showLikeAction: false, showCommentAction: true },
  cacheSetting: { autoCleanCache: false, cacheSizeLimit: 2 ** 31 },
  readSetting: {
    readMode: 2,
    sidePaddingEnabled: true,
    sidePaddingPercent: 18,
    autoScroll: true,
    autoScrollPageIntervalMs: 3200,
    preloadImageCount: 5,
    pageInfoHorizontalPosition: 'right',
    doubleTapOpenMenu: true,
    landscapeReader: true,
  },
  eInkSetting: {
    enabled: true,
    autoRefreshEveryNTurns: 7,
    refreshMode: 'whiteFlash',
  },
  syncSetting: { secretKey: 'ignore' },
  customExportPath: 'ignore',
  appLockSetting: { enabled: true },
  unknown: 'ignore',
};
function native(settings) {
  const { data, config } = decodeReaderZip(exportReaderBackup(store()));
  data.userSetting = [{ globalSettingData: JSON.stringify(settings) }];
  delete config.scope;
  return Buffer.from(
    encodeReaderZip(config, data)
      .toString('latin1')
      .replaceAll('reader.json', 'config.json'),
    'latin1',
  );
}
test('原版全局设置映射到目标应用使用的存储键和读取函数', () => {
  const s = store();
  s.set('reader:sync:settings:v1', 'local');
  const preview = prepareReaderRestore(s, native(source), false, true);
  expect(preview.settings).toBe(true);
  expect(s.getAllKeys()).toEqual(['reader:sync:settings:v1']);
  preview.commit();
  expect(s.getString('appearance:language:v1')).toBe('en_US');
  expect(visibleTabs(s)).not.toContain('cloud');
  expect(startupTab(s)).toBe('home');
  expect(s.getString('reader:mode')).toBe('rtl');
  expect(s.getString('reader:doubleTap')).toBe('menu');
  expect(s.getString('reader:orientation')).toBe('landscape');
  expect(readAutoReadSettings(s)).toMatchObject({
    enabled: true,
    pageMs: 3200,
  });
  expect(readReaderInfoSettings(s).horizontal).toBe('right');
  expect(readDisplaySettings(s)).toMatchObject({
    sidePadding: true,
    paddingPercent: 18,
  });
  expect(readEinkSettings(s)).toMatchObject({
    enabled: true,
    autoRefreshTurns: 7,
    refreshMode: 'whiteFlash',
  });
  expect(s.getString('bookshelf:favorite:display')).toBe('root');
  expect(s.getString('bookshelf:download:display')).toBe('flat');
  expect(readShelfHome(s)).toBe('downloads');
  expect(initialShelfSort(s, 'favorite')).toBe('va');
  expect(s.getString('appearance:comicDetail:showLikeAction')).toBe('false');
  expect(readDetailActions(s)).toEqual([
    'Comment',
    'LocalCollect',
    'CloudCollect',
  ]);
  expect(JSON.parse(s.getString('reader:cacheSetting:v1'))).toEqual(
    source.cacheSetting,
  );
  expect(s.getString('reader:sync:settings:v1')).toBe('local');
  const out = exportGlobalSettings(s)[0].globalSettingData;
  expect(out).not.toContain('ignore');
  expect(JSON.parse(out)).toMatchObject({
    themeMode: 'dark',
    searchHistory: source.searchHistory,
    readSetting: source.readSetting,
    bookshelfSetting: source.bookshelfSetting,
  });
});
test.each([true, false])(
  '新备份往返保留所有受支持的设置，图源选项 %s',
  async include => {
    const s = store(stageGlobalSettings(source)),
      target = store();
    const zip = exportReaderBackup(s, include, true);
    const plan = prepareReaderRestore(target, zip, true, true);
    expect(!!plan.sources).toBe(include);
    if (include)
      await plan.verifySources(async () => {
        throw Error('empty sources');
      });
    plan.commit();
    expect(captureGlobalSettings(target)).toEqual(captureGlobalSettings(s));
  },
);
test('旧包、空设置表或用户关闭设置恢复时保留偏好', () => {
  const s = store();
  s.set('reader:mode', 'ltr');
  for (const [zip, restore] of [
    [exportReaderBackup(store()), true],
    [exportReaderBackup(store(), true), true],
    [native(source), false],
    [native(null), false],
  ]) {
    const plan = prepareReaderRestore(s, zip, false, restore);
    expect(plan.settings).toBe(false);
    plan.commit();
    expect(s.getString('reader:mode')).toBe('ltr');
  }
});
test('损坏设置不能部分覆盖，预览期间新增设置会阻止整批提交', () => {
  const s = store();
  s.set('search:bookmarks:v1', '[]');
  for (const patch of [
    { themeMode: 'invalid' },
    { readSetting: { readMode: 9 } },
    { maskedKeywords: [{}] },
    { eInkSetting: { autoRefreshEveryNTurns: 99 } },
    { cacheSetting: { cacheSizeLimit: 0 } },
    { localeFollowsSystem: 1 },
  ]) {
    expect(() => prepareReaderRestore(s, native(patch), false, true)).toThrow();
    expect(s.getAllKeys()).toEqual(['search:bookmarks:v1']);
  }
  const preview = prepareReaderRestore(s, native(source), false, true);
  s.set('appearance:tab:home', 'false');
  expect(preview.commit).toThrow();
  expect(s.getString('search:bookmarks:v1')).toBe('[]');
});
test('新包明确携带设置时缺表拒绝，忽略外部自定义键', () => {
  const { config, data } = decodeReaderZip(
    exportReaderBackup(store(), false, true),
  );
  delete data.userSetting;
  expect(() =>
    prepareReaderRestore(store(), encodeReaderZip(config, data), false, true),
  ).toThrow();
  expect(
    stageGlobalSettings({ 'reader:sync:settings:v1': 'untrusted' }).has(
      'reader:sync:settings:v1',
    ),
  ).toBe(false);
});

test('兼容 3.x 版本仍需完整表，空设置表不会重置本机', () => {
  const { config, data } = decodeReaderZip(exportReaderBackup(store()));
  const pack = version =>
    Buffer.from(
      encodeReaderZip({ ...config, version }, data)
        .toString('latin1')
        .replaceAll('reader.json', 'config.json'),
      'latin1',
    );
  data.userSetting = [];
  const s = store();
  s.set('reader:mode', 'rtl');
  const preview = prepareReaderRestore(s, pack('3.1.4'), false, true);
  expect(preview.version).toBe('3.1.4');
  expect(preview.settings).toBe(false);
  preview.commit();
  expect(s.getString('reader:mode')).toBe('rtl');
  expect(() => prepareReaderRestore(s, pack('4.0.0'), false, true)).toThrow();
  delete data.comicReadPreference;
  expect(() => prepareReaderRestore(s, pack('3.1.4'), false, true)).toThrow();
});

test('纯黑与主色按原版 ARGB 整数往返，拒绝无效色值',()=>{
 const data={...source,seedColor:0xff18a883,isAMOLED:false};
 const result=JSON.parse(exportGlobalSettings(store(stageGlobalSettings(data)))[0].globalSettingData);
 expect(result).toMatchObject({seedColor:0xff18a883,isAMOLED:false});
 for(const seedColor of [-1,0x100000000,0xff000000+.2])expect(()=>stageGlobalSettings({...source,seedColor})).toThrow();
});
