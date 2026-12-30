import { DownloadQueue } from '../src/reader/downloadQueue';
import { RecoverableBatchStorage } from '../src/sync/recoverableBatch';
import {
  exportReaderBackup,
  prepareReaderRestore,
} from '../src/storage/readerBackup';
import { decodeReaderZip, encodeReaderZip } from '../src/storage/readerZip';

const key = 'reader:downloadQueue:v1';
const chapter = id => ({
  source: 'source',
  comicId: 'comic',
  title: 'Title',
  chapter: { id, name: id, order: Number(id), groupTitle: '', extern: {} },
});
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
function setup(worker = jest.fn()) {
  const map = new Map();
  const raw = {
    getString: k => map.get(k),
    getAllKeys: () => [...map.keys()],
    set: (k, v) => map.set(k, v),
    remove: k => map.delete(k),
  };
  const storage = new RecoverableBatchStorage(raw);
  const queue = new DownloadQueue(storage, worker);
  const { data, config } = decodeReaderZip(exportReaderBackup(storage));
  data.downloadTask = [
    { comicId: 'stale', isDownloading: true, dbTaskInfoStr: 'never replay' },
  ];
  const native = Buffer.from(
    encodeReaderZip(config, data)
      .toString('latin1')
      .replaceAll('reader.json', 'config.json'),
    'latin1',
  );
  const plan = () => prepareReaderRestore(storage, native, false, false, queue);
  return { map, raw, storage, queue, plan };
}
test('预览期间不停止下载，确认后等待正在写入的章节结束再清空，保留已有离线记录', async () => {
  let release, signal, report;
  const worker = jest.fn((task, s, p) => {
    signal = s;
    report = p;
    return new Promise(done => {
      release = done;
    });
  });
  const { storage, queue, plan } = setup(worker);
  const record = 'reader-download:v1:["source","comic"]';
  storage.set(record, 'saved');
  storage.set('search:bookmarks:v1', '[]');
  queue.enqueue([chapter('1'), chapter('2')]);
  queue.start();
  await tick();
  const preview = plan();
  expect(preview.pendingTasks).toBe(2);
  expect(signal.aborted).toBe(false);
  report(1, 8);
  const restoring = preview.commit();
  expect(signal.aborted).toBe(true);
  expect(queue.enqueue([chapter('3')])).toBe(0);
  expect(queue.cancel(chapter('2'))).toBe(false);
  await expect(
    queue.withSourceDeletion('source', async () => {}),
  ).rejects.toThrow();
  expect(storage.getString('search:bookmarks:v1')).toBe('[]');
  release();
  await restoring;
  report(5, 8);
  await tick();
  expect(worker).toHaveBeenCalledTimes(1);
  expect(queue.list()).toEqual([]);
  expect(storage.getString(record)).toBe('saved');
  expect(storage.getString('search:bookmarks:v1')).toBeUndefined();
  expect(storage.getString(key)).toBe('[]');
  const restart = new DownloadQueue(storage, worker);
  restart.start();
  await tick();
  expect(worker).toHaveBeenCalledTimes(1);
});
test('确认期间新增下载任务时拒绝导入，保留原队列', async () => {
  const { queue, plan } = setup();
  queue.enqueue([chapter('1')]);
  const preview = plan();
  queue.enqueue([chapter('2')]);
  await expect(preview.commit()).rejects.toThrow('changed');
  expect(queue.list()).toHaveLength(2);
});
test('确认期间完成并重新下载同名章节时拒绝旧确认', async () => {
  const { queue, plan } = setup(async () => {});
  queue.start();
  queue.enqueue([chapter('1')]);
  const preview = plan();
  await tick();
  queue.enqueue([chapter('1')]);
  await expect(preview.commit()).rejects.toThrow('changed');
  await tick();
});
test('用户离开或本地数据变化时恢复暂停的任务', async () => {
  let release;
  const worker = jest
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise(resolve => {
          release = resolve;
        }),
    )
    .mockResolvedValue(undefined);
  const { queue, plan } = setup(worker);
  queue.enqueue([chapter('1')]);
  queue.start();
  await tick();
  let active = true;
  const restore = plan().commit(() => active);
  active = false;
  release();
  await expect(restore).rejects.toThrow('cancelled');
  await tick();
  expect(worker).toHaveBeenCalledTimes(2);
});
test('清队列写入中断时与阅读记录在同一日志中重放', async () => {
  const { raw, storage, queue, plan } = setup();
  queue.enqueue([chapter('1')]);
  storage.set('search:bookmarks:v1', '[]');
  let failed = false;
  const set = raw.set;
  raw.set = (k, v) => {
    if (!failed && k === key) {
      failed = true;
      throw Error('interrupted');
    }
    set(k, v);
  };
  await plan().commit();
  expect(failed).toBe(true);
  expect(queue.list()).toEqual([]);
  expect(storage.getString(key)).toBe('[]');
  expect(storage.getString('search:bookmarks:v1')).toBeUndefined();
});
test('写入恢复日志前失败时任务不丢失', async () => {
  const { raw, storage, queue, plan } = setup();
  queue.enqueue([chapter('1')]);
  const previous = storage.getString(key);
  raw.set = () => {
    throw Error('disk full');
  };
  await expect(plan().commit()).rejects.toThrow('disk full');
  expect(storage.getString(key)).toBe(previous);
  expect(queue.list()).toHaveLength(1);
});
