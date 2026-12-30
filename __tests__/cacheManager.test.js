import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import {
  CacheManager,
  cacheSizeText,
  cacheLimits,
  limitLabel,
  scanImageCache,
} from '../src/storage/cacheManager';
import { StorageSettingsScreen } from '../src/settings/StorageSettingsScreen';
import { AssetFiles } from '../src/storage/assetFiles';
jest.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  Pressable: 'Pressable',
  Switch: 'Switch',
  ScrollView: 'ScrollView',
  ActivityIndicator: 'ActivityIndicator',
  StatusBar: { setBarStyle: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'SafeAreaView',
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));

jest.mock('../src/ui/InTreeOverlay', () => ({
  InTreeOverlay: 'Overlay',
}));
jest.mock('../src/storage/htyfBackup', () => ({
  pickReaderBackup: jest.fn(),
  saveReaderBackup: jest.fn(),
}));
global.IS_REACT_ACT_ENVIRONMENT = true;
const base = '/host/cache/breeze/',
  images = base + 'images',
  avatars = base + 'comment-avatars';
function entry(dir, name, size = 0, folder = false) {
  return {
    name,
    path: dir + '/' + name,
    size,
    isDirectory: () => folder,
    isFile: () => !folder,
  };
}
function fixture(size = 1024) {
  const data = new Map(),
    storage = { getString: k => data.get(k), set: (k, v) => data.set(k, v) };
  const directories = new Map([
    [
      images,
      [
        entry(images, 'f_1', 0, true),
        entry(images, 'sentry', 0, true),
        entry(images, '../other', 123),
        entry(images, 'nested/sibling', 99),
        entry(images, 'f_3.part.task.123.1', 99),
        { ...entry(images, 'file', 999), path: '/user/download/file' },
      ],
    ],
    [images + '/sentry', [entry(images + '/sentry', 'log', 500)]],
    [images + '/f_1', [entry(images + '/f_1', 'file', size)]],
    [avatars, [entry(avatars, 'icon', 1024)]],
    [base + 'download', [entry(base + 'download', 'book', 5000)]],
  ]);
  const files = {
    root: () => '/host/cache/',
    exists: async dir => directories.has(dir),
    list: jest.fn(async dir => directories.get(dir)),
    remove: jest.fn(async path => {
      const dir = path.substring(0, path.lastIndexOf('/'));
      directories.set(
        dir,
        directories.get(dir).filter(e => e.path !== path),
      );
      return true;
    }),
  };
  return {
    data,
    storage,
    files,
    directories,
    cache: new CacheManager(storage, files),
  };
}
test('字节单位、上限选项与未识别配置采用原版默认值', () => {
  expect(
    [0, 47, 1024, 1536, 2 ** 20, 2 ** 30, 1.25 * 2 ** 30].map(cacheSizeText),
  ).toEqual([
    '0 B',
    '47 B',
    '1.0 KB',
    '1.5 KB',
    '1.0 MB',
    '1.00 GB',
    '1.25 GB',
  ]);
  expect(cacheLimits.map(limitLabel)).toEqual([
    '512 MB',
    '1 GB',
    '2 GB',
    '4 GB',
    '8 GB',
    '16 GB',
  ]);
  const { cache, data } = fixture();
  expect(cache.read()).toEqual({
    cacheSizeLimit: 2 ** 30,
    autoCleanCache: true,
  });
  data.set('reader:cacheSetting:v1', 'null');
  expect(cache.read().autoCleanCache).toBe(true);
  expect(cache.save({ cacheSizeLimit: -1 }).cacheSizeLimit).toBe(2 ** 30);
});
test('仅扫描本应用图片与头像，不触碰宿主、下载、临时写入和越界条目', async () => {
  const { cache, files } = fixture();
  expect(await cache.measure()).toBe(2048);
  await cache.clear();
  expect(files.remove.mock.calls.map(args => args[0]).sort()).toEqual([
    avatars + '/icon',
    images + '/f_1/file',
  ]);
  expect(await cache.measure()).toBe(0);
  for (const root of [
    '/',
    'relative',
    '/host/../download',
    '/host/./cache',
    '/bad\\path',
  ])
    await expect(
      scanImageCache({ ...files, root: () => root }, true),
    ).rejects.toThrow('路径');
  expect(files.remove).toHaveBeenCalledTimes(2);
});
test('设置页手动清理使用同路径队列，旧图片恢复请求不会误删重写的缓存', async () => {
  const { files } = fixture();
  const asset = new AssetFiles({ size: async () => 1, remove: files.remove });
  const path = avatars + '/icon',
    lease = asset.watchVersion(path);
  await scanImageCache({ ...files, remove: p => asset.remove(p) }, true);
  expect(await asset.remove(path, lease.version)).toBe(false);
  lease.release();
});
test('达到上限后仅标记，下一次启动清除一次，再启动不清空新增文件', async () => {
  const { cache, files, storage } = fixture(2 ** 30 - 1024);
  await cache.checkLimit();
  expect(cache.pending).toBe(true);
  expect(files.remove).not.toHaveBeenCalled();
  const next = new CacheManager(storage, files);
  await Promise.all([next.clearAtStartup(), next.clearAtStartup()]);
  expect(next.pending).toBe(false);
  expect(files.remove).toHaveBeenCalledTimes(2);
});
test('关闭自动清理或修改阈值撤销历史标记，关闭后不扫描', async () => {
  const { cache, files } = fixture(2 ** 30);
  await cache.checkLimit();
  expect(cache.pending).toBe(true);
  cache.save({ cacheSizeLimit: 2 ** 31 });
  expect(cache.pending).toBe(false);
  cache.save({ cacheSizeLimit: cacheLimits[0] });
  await cache.checkLimit();
  expect(cache.pending).toBe(true);
  cache.save({ autoCleanCache: false });
  files.list.mockClear();
  await cache.clearAtStartup();
  await cache.checkLimit();
  expect(files.list).not.toHaveBeenCalled();
  expect(files.remove).not.toHaveBeenCalled();
});
test('清理失败上报并保留待办，后续操作仍能进行', async () => {
  const { cache, files } = fixture(2 ** 30);
  await cache.checkLimit();
  files.remove.mockRejectedValueOnce(Error('I/O'));
  await expect(cache.clearAtStartup()).rejects.toThrow('清理失败');
  expect(cache.pending).toBe(true);
  expect(await cache.measure()).toBe(1024);
  await cache.clear();
  expect(cache.pending).toBe(false);
  expect(await cache.measure()).toBe(0);
});
async function mount(props) {
  let tree;
  const render = extra => (
    <StorageSettingsScreen
      header={title => <Title value={title} />}
      focused
      {...props}
      {...extra}
    />
  );
  await act(async () => {
    tree = Renderer.create(render({}));
  });
  const press = label =>
    act(async () => {
      tree.root
        .findAllByType('Pressable')
        .find(p => p.props.accessibilityLabel === label)
        .props.onPress();
    });
  const has = value =>
    tree.root.findAllByType('Text').some(p => p.props.children === value);
  return {
    tree,
    press,
    has,
    update: extra => act(async () => tree.update(render(extra))),
    close: () => act(async () => tree.unmount()),
  };
}
const Title = 'Title';
test('存储页进入缓存设置，返回后重新统计', async () => {
  const { cache } = fixture(),
    openCache = jest.fn(),
    { press, has, update, close } = await mount({ cache, openCache });
  expect(has('2.0 KB')).toBe(true);
  await press('缓存');
  expect(openCache).toHaveBeenCalledTimes(1);
  await update({ focused: false });
  await cache.clear();
  await update({ focused: true });
  expect(has('0 B')).toBe(true);
  await close();
});
test('取消不会清理，确认后重新计算。上限和开关持久化', async () => {
  const { cache, files, storage } = fixture(),
    { tree, press, has, close } = await mount({ cache, dark: true });
  await press('清理');
  await press('取消');
  expect(files.remove).not.toHaveBeenCalled();
  await press('缓存上限');
  await press('16 GB');
  await act(async () =>
    tree.root.findByType('Switch').props.onValueChange(false),
  );
  expect(new CacheManager(storage, files).read()).toEqual({
    cacheSizeLimit: 2 ** 34,
    autoCleanCache: false,
  });
  await press('清理');
  await press('确定');
  expect(has('缓存已清理')).toBe(true);
  expect(has('0 B')).toBe(true);
  await close();
});
test('英文界面统计异常可重试，清理失败不显示成功', async () => {
  const { cache, files } = fixture();
  files.list.mockRejectedValueOnce(Error('access'));
  const { press, has, close } = await mount({ cache, english: true });
  expect(has('Calculate failed')).toBe(true);
  await press('Recalculate');
  expect(has('2.0 KB')).toBe(true);
  files.remove.mockRejectedValueOnce(Error('access'));
  await press('Clear');
  await press('OK');
  expect(has('Clear failed')).toBe(true);
  expect(has('Cache cleared')).toBe(false);
  await close();
});

test('阅读备份导入须明确确认，取消选择不写入', async () => {
  const { cache } = fixture(),
    { press, close, has } = await mount({ cache, backup: true });
  const io = require('../src/storage/htyfBackup');
  io.saveReaderBackup.mockResolvedValue(true);
  await press('导出数据');
  expect(has('导出成功')).toBe(true);
  io.pickReaderBackup.mockResolvedValueOnce(null);
  await press('导入数据');
  expect(has('确认导入')).toBe(false);
  const commit = jest.fn();
  io.pickReaderBackup.mockResolvedValue({
    commit,
    version: '3.1.5',
    exportedAt: 123,
    favorites: 0,
    histories: 2,
  });
  await press('导入数据');
  expect(commit).not.toHaveBeenCalled();
  expect(has('确认导入')).toBe(true);
  await press('取消');
  expect(commit).not.toHaveBeenCalled();
  await press('导入数据');
  await press('覆盖并导入');
  expect(commit).toHaveBeenCalledTimes(1);
  expect(has('导入成功')).toBe(true);
  await close();
});

test('图源恢复显示信任提示，拒绝身份不符的脚本，成功才刷新', async () => {
  const { cache } = fixture(),
    { press, close, has } = await mount({ cache, backup: true });
  const io = require('../src/storage/htyfBackup'),
    commit = jest.fn(),
    verifySources = jest
      .fn()
      .mockRejectedValueOnce(Error('wrong id'))
      .mockResolvedValueOnce(undefined);
  const refresh = jest.fn(),
    unsubscribe =
      require('../src/sync/readerSyncEvents').subscribeSourceRestore(refresh);
  io.pickReaderBackup.mockResolvedValue({
    commit,
    verifySources,
    sources: { count: 2, enabled: 1 },
    version: '3.1.5',
    exportedAt: 123,
    favorites: 0,
    histories: 2,
  });
  await press('导入数据');

  expect(has('信任并导入')).toBe(true);
  expect(verifySources).not.toHaveBeenCalled();
  await press('信任并导入');
  expect(commit).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
  await press('导入数据');
  await press('信任并导入');
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(commit).toHaveBeenCalledTimes(1);
  expect(has('导入成功')).toBe(true);
  unsubscribe();
  await close();
});

test('版本不同时提示并在设置提交后只刷新一次，关闭设置开关传给选择器', async () => {
  const { cache } = fixture(),
    { tree, press, has, close } = await mount({
      cache,
      backup: true,
      dark: true,
      english: true,
    });
  const io = require('../src/storage/htyfBackup');
  const committed = jest.fn(),
    refresh = jest.fn(),
    unsubscribe =
      require('../src/sync/readerSyncEvents').subscribeSettingsRestore(refresh);
  io.pickReaderBackup.mockResolvedValue({
    commit: committed,
    version: '3.1.4',
    exportedAt: 100,
    settings: true,
    histories: 1,
    favorites: 0,
  });
  await press('Import data');
  expect(has('Backup version differs')).toBe(true);
  expect(has('Current version 3.1.5 · Backup version 3.1.4')).toBe(true);
  expect(refresh).not.toHaveBeenCalled();
  await press('Replace and import');
  expect(committed).toHaveBeenCalledTimes(1);
  expect(refresh).toHaveBeenCalledTimes(1);
  await act(async () =>
    tree.root
      .findAllByType('Switch')
      .find(node => node.props.accessibilityLabel === 'Restore global settings')
      .props.onValueChange(false),
  );
  io.pickReaderBackup.mockResolvedValue(null);
  await press('Import data');
  expect(io.pickReaderBackup).toHaveBeenLastCalledWith(true, false);
  unsubscribe();
  await close();
});

test('默认打包下载，导入确认展示替换范围和队列数量，取消后及时释放副本', async () => {
  const { cache } = fixture(),
    { tree, press, close } = await mount({ cache, backup: true });
  const io = require('../src/storage/htyfBackup');
  const toggle = tree.root
    .findAllByType('Switch')
    .find(node => node.props.accessibilityLabel === '包含下载的漫画');
  expect(toggle.props.value).toBe(true);
  io.saveReaderBackup.mockResolvedValue(true);
  await press('导出数据');
  expect(io.saveReaderBackup).toHaveBeenLastCalledWith(
    true,
    true,
    expect.any(Function),
  );
  await act(async () => toggle.props.onValueChange(false));
  await press('导出数据');
  expect(io.saveReaderBackup).toHaveBeenLastCalledWith(
    true,
    false,
    expect.any(Function),
  );
  const commit = jest.fn(),
    dispose = jest.fn().mockResolvedValue(undefined);
  io.pickReaderBackup.mockResolvedValue({
    commit,
    dispose,
    version: '3.1.5',
    favorites: 1,
    histories: 2,
    exportedAt: 100,
    downloads: { count: 3, files: 4 },
    pendingTasks: 5,
  });
  await press('导入数据');
  const text = tree.root
    .findAllByType('Text')
    .map(t => t.props.children)
    .join('');
  expect(text).toContain('3 本漫画、4 个文件');
  expect(text).toContain('清空本机 5 个下载任务');
  expect(dispose).not.toHaveBeenCalled();
  await press('取消');
  expect(commit).not.toHaveBeenCalled();
  expect(dispose).toHaveBeenCalledTimes(1);
  await press('导入数据');
  await press('覆盖并导入');
  expect(commit).toHaveBeenCalledTimes(1);
  expect(dispose).toHaveBeenCalledTimes(2);
  await close();
});

test('自定义漫画导出路径保存、取消、拒绝无效值与清除', async () => {
  const { cache, storage } = fixture();
  const pick = jest
    .fn()
    .mockResolvedValueOnce(
      'content://com.android.externalstorage.documents/tree/primary%3ABooks%2FZIP',
    )
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce('file:///etc');
  const directory = require('../src/storage/exportDirectory').exportDirectory(
    storage,
    pick,
  );
  const { press, has, close } = await mount({
    cache,
    openCache: jest.fn(),
    directory,
  });
  expect(has('未设置')).toBe(true);
  for (let i = 0; i < 3; i++) {
    await press('自定义导出路径');
    expect(has('primary:Books/ZIP')).toBe(true);
  }
  expect(has('无法设置导出路径')).toBe(true);
  await press('清除');
  expect(directory.read()).toBe('');
  expect(has('未设置')).toBe(true);
  await close();
});
