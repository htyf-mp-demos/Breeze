import { RecoverableBatchStorage } from '../src/sync/recoverableBatch';
import { removeInstalledPlugin } from '../src/plugin/removeInstalledPlugin';
import { PluginRegistry } from '../src/plugin/pluginRegistry';
import { FolderShelfStore } from '../src/reader/folderShelfStore';
import { ReadHistoryStore } from '../src/reader/readHistory';
import { FavoriteStore } from '../src/reader/favoriteStore';
import { DownloadQueue } from '../src/reader/downloadQueue';
import { pendingDownloadCleanups } from '../src/reader/downloadDeleteJournal';
import { PluginCache } from '../src/plugin/cacheRoutes';
import { writePluginDebug, readPluginDebug } from '../src/plugin/pluginDebug';
const item = {
  id: 'books',
  name: 'Books',
  version: '1',
  bundle: 'original',
  sourceUrl: '',
  enabled: true,
};
const task = source => ({
  source,
  comicId: 'c',
  title: 'M',
  chapter: { id: '1', name: 'Start', order: 1, groupTitle: '', extern: {} },
});
const fileKey = source => 'reader-download:v1:' + JSON.stringify([source, 'c']);
function fixture() {
  const data = new Map(),
    storage = new RecoverableBatchStorage({
      getString: k => data.get(k),
      set: (k, v) => data.set(k, v),
      getAllKeys: () => [...data.keys()],
    });
  let id = 0;
  const registry = new PluginRegistry(storage),
    store = new FolderShelfStore(storage, 'device', () => String(++id));
  const history = new ReadHistoryStore(storage),
    favorites = new FavoriteStore(storage),
    cache = new PluginCache();
  const queue = new DownloadQueue(storage, async () => {}),
    removeFiles = jest.fn(async () => {});
  const folder = store.create('favorite', null, 'F'),
    download = store.create('download', null, 'D');
  const items = [];
  for (const source of ['books', 'books2']) {
    registry.save({ ...item, id: source });
    writePluginDebug(storage, source, {
      enabled: true,
      url: 'https://example.test/script',
    });
    data.set('plugin-config:' + source, '{"user":1}');
    const entry = {
      source,
      comicId: 'c',
      title: 'Test',
      description: '',
      cover: {},
      creator: {},
      titleMeta: [],
      metadata: [],
    };
    store.setFavoriteFolders(entry, [null, folder.syncId]);
    history.save({
      ...entry,
      chapterId: 'a',
      chapterTitle: 'A',
      chapterOrder: 1,
      pageIndex: 2,
    });
    const record = { ...entry, chapters: [] };
    items.push(record);
    data.set(fileKey(source), JSON.stringify(record));
    store.addComic('download', download.syncId, source + ':c');
    cache.routes(source).get('cache.set')(['key', 'value']);
  }
  return {
    item,
    storage,
    registry,
    store,
    history,
    favorites,
    offline: {
      list: () => items.filter(record => data.get(fileKey(record.source))),
    },
    queue,
    removeFiles,
    cache,
    clearCache: source => cache.clearPlugin(source),
    folder,
    download,
  };
}
test('删除单个插件会取消其任务、清理本地数据并保留同名漫画的其他来源', async () => {
  const o = fixture();
  o.queue.enqueue([task('books')]);
  await removeInstalledPlugin(o);
  expect(o.registry.list().map(p => p.id)).toEqual(['books2']);
  expect(o.queue.list()).toHaveLength(0);
  expect(o.removeFiles).toHaveBeenCalledWith({ source: 'books', comicId: 'c' });
  expect(o.removeFiles).toHaveBeenCalledTimes(1);
  expect(o.offline.list().map(p => p.source)).toEqual(['books2']);
  for (const collection of [o.history, o.favorites])
    expect(collection.list().map(p => p.source)).toEqual(['books2']);
  for (const kind of ['favorite', 'history']) {
    const raw = o.storage.getString(
      'reader-' + kind + ':v1:' + JSON.stringify(['books', 'c']),
    );
    expect(JSON.parse(raw).deleted).toBe(true);
  }
  for (const [kind, id] of [
    ['favorite', o.folder.syncId],
    ['favorite', null],
    ['download', o.download.syncId],
  ])
    expect(o.store.links(kind, id).map(link => link.comicUniqueKey)).toEqual([
      'books2:c',
    ]);
  expect(o.storage.getString('plugin-config:books')).toBe('{}');
  expect(o.storage.getString('plugin-config:books2')).toBe('{"user":1}');
  expect(readPluginDebug(o.storage, 'books').enabled).toBe(false);
  expect(readPluginDebug(o.storage, 'books2').enabled).toBe(true);
  expect(o.cache.routes('books').get('cache.get')(['key'])).toBeNull();
  expect(o.cache.routes('books2').get('cache.get')(['key'])).toBe('value');
});
test('文件清理失败保留清理日志和插件，释放队列及注册表锁', async () => {
  const o = fixture();
  o.removeFiles.mockImplementation(async () => {
    expect(() => o.registry.save({ ...item, bundle: 'raced' }, true)).toThrow(
      '正在删除',
    );
    expect(o.queue.enqueue([task('books')])).toBe(0);
    throw Error('disk');
  });
  await expect(removeInstalledPlugin(o)).rejects.toThrow('disk');
  expect(o.registry.get('books')).toEqual(item);
  expect(o.history.list()).toHaveLength(2);
  expect(pendingDownloadCleanups(o.storage).map(p => p.source)).toContain(
    'books',
  );
  expect(o.queue.enqueue([task('books')])).toBe(1);
  expect(() => o.registry.save(item, true)).not.toThrow();
});
test('旧确认框不删除已换包的新实例，保留本地漫画', async () => {
  const o = fixture();
  o.registry.save({ ...item, bundle: 'new' }, true);
  await expect(removeInstalledPlugin(o)).rejects.toThrow('变更');
  await expect(
    removeInstalledPlugin({
      ...o,
      item: { ...item, id: 'zephyr_local_comic' },
    }),
  ).rejects.toThrow('本地漫画');
  expect(o.removeFiles).not.toHaveBeenCalled();
  expect(o.favorites.list()).toHaveLength(2);
});
test('等待正在写入的下载取消后才读索引，保留其他来源的队列', async () => {
  const o = fixture();
  let release, started;
  const waiting = new Promise(resolve => {
    release = resolve;
  });
  const active = new Promise(resolve => {
    started = resolve;
  });
  const order = [];
  const queue = new DownloadQueue(
    o.storage,
    async (entry, signal) => {
      if (entry.source === 'books') {
        started(signal);
        await waiting;
        order.push('write finished');
      } else throw Error('other task');
    },
    async entry => {
      order.push('cleanup ' + entry.source);
    },
  );
  queue.enqueue([task('books'), task('books2')]);
  queue.start();
  const signal = await active;
  const removal = removeInstalledPlugin({
    ...o,
    queue,
    offline: {
      list: () => {
        order.push('index');
        return o.offline.list();
      },
    },
  });
  await Promise.resolve();
  expect(signal.aborted).toBe(true);
  expect(order).toEqual([]);
  expect(queue.enqueue([{ ...task('books'), comicId: 'new' }])).toBe(0);
  await expect(removeInstalledPlugin({ ...o, queue })).rejects.toThrow(
    '正在删除',
  );
  release();
  await removal;
  expect(order).toEqual(['write finished', 'cleanup books', 'index']);
  expect(queue.list().map(entry => entry.source)).toEqual(['books2']);
  expect(o.registry.get('books2')).toBeTruthy();
});
