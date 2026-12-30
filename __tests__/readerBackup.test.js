import Zip from 'adm-zip';
import { RecoverableBatchStorage } from '../src/sync/recoverableBatch';
import {
  exportReaderBackup,
  prepareReaderRestore,
} from '../src/storage/readerBackup';
import { decodeReaderZip, encodeReaderZip } from '../src/storage/readerZip';
import { SearchBookmarkStore } from '../src/plugin/searchBookmarkStore';

const history = {
  source: 'p',
  comicId: 'c',
  title: '漫画',
  description: '',
  cover: {},
  creator: {},
  titleMeta: [],
  metadata: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
  deleted: false,
  chapterId: 'ep',
  chapterTitle: '第一章',
  chapterOrder: 1,
  pageIndex: 3,
  lastReadAt: '2026-01-02T00:00:00Z',
};
const key = 'reader-history:v1:["p","c"]',
  shelf = 'reader:sync:folder-links:v1';
function setup() {
  const values = new Map();
  const raw = {
    getString: k => values.get(k),
    set: (k, v) => values.set(k, v),
    getAllKeys: () => [...values.keys()],
    remove: k => values.delete(k),
  };
  return { values, raw, storage: new RecoverableBatchStorage(raw) };
}
function fixture() {
  const { storage } = setup();
  storage.set(key, JSON.stringify(history));
  new SearchBookmarkStore(storage).add({
    source: 'p',
    keyword: '查找',
    extern: { page: 1 },
    anchorComicId: 'c',
    anchorTitle: '漫画',
    anchorCover: {},
    anchorPage: 2,
    anchorIndex: 3,
  });
  return exportReaderBackup(storage);
}
test('独立 ZIP 读取器校验导出，原版不会识别为全库备份', () => {
  const zip = new Zip(fixture());
  expect(zip.test()).toBe(true);
  expect(zip.getEntries().map(e => e.entryName)).toEqual([
    'reader.json',
    'objectbox.json',
  ]);
  expect(
    JSON.parse(zip.readAsText('objectbox.json')).unifiedComicHistory[0].title,
  ).toBe('漫画');
});
test('预览无写入，确认时替换历史与搜索书签，保留下载和设置', () => {
  const { storage, values } = setup();
  const folder = {
    syncId: 'folder',
    parentSyncId: null,
    uniqueKey: '|下载|download',
    name: '下载',
    typeData: 'download',
    versionVectorJson: '{"remote":1}',
    deletedAt: null,
    createdAt: 1,
    updatedAt: 2,
  };
  storage.set(
    shelf,
    JSON.stringify({ version: 1, folders: [folder], links: [] }),
  );
  storage.set('reader-download:v1:["p","c"]', 'local');
  storage.set('plugin-config:p', 'private');
  storage.set(
    key,
    JSON.stringify({
      ...history,
      pageIndex: 10,
      updatedAt: '2099-01-01T00:00:00Z',
    }),
  );
  const original = new Map(values);
  const plan = prepareReaderRestore(storage, fixture());
  expect(values).toEqual(original);
  plan.commit();
  expect(JSON.parse(storage.getString(key)).pageIndex).toBe(3);
  expect(new SearchBookmarkStore(storage).list()[0].keyword).toBe('查找');
  expect(JSON.parse(storage.getString(shelf)).folders[0]).toMatchObject(folder);
  expect(storage.getString('reader-download:v1:["p","c"]')).toBe('local');
  expect(storage.getString('plugin-config:p')).toBe('private');
});
test('确认期间新增记录阻止覆盖', () => {
  const { storage } = setup();
  const plan = prepareReaderRestore(storage, fixture());
  storage.set(key, JSON.stringify(history));
  expect(() => plan.commit()).toThrow();
  expect(storage.getString('search:bookmarks:v1')).toBeUndefined();
});
test('新实例重放中断的删除事务', () => {
  const { storage, raw, values } = setup();
  prepareReaderRestore(storage, fixture()).commit();
  const plan = prepareReaderRestore(
    storage,
    exportReaderBackup(setup().storage),
  );
  raw.remove = jest
    .fn(k => values.delete(k))
    .mockImplementationOnce(k => values.delete(k))
    .mockImplementationOnce(() => {
      throw Error('interrupted');
    });
  expect(() => plan.commit()).toThrow('interrupted');
  expect(new RecoverableBatchStorage(raw).getAllKeys()).toEqual([]);
});
test('原版配置、无下载目录，忽略插件与全局设置', () => {
  const { storage } = setup(),
    { data, config } = decodeReaderZip(fixture());
  delete config.scope;
  data.pluginInfo = [{ originScript: 'untrusted' }];
  const native = Buffer.from(
    encodeReaderZip(config, data)
      .toString('latin1')
      .replaceAll('reader.json', 'config.json'),
    'latin1',
  );
  prepareReaderRestore(storage, native).commit();
  expect(storage.getAllKeys().sort()).toEqual([key, 'search:bookmarks:v1']);
});
test('损坏、路径替换、缺表和含下载的包全部拒绝', () => {
  const { storage, values } = setup(),
    zip = fixture(),
    { data, config } = decodeReaderZip(zip);
  const bad = Buffer.from(zip);
  bad[bad.indexOf('漫画')] ^= 1;
  for (const bytes of [
    bad,
    zip.subarray(0, -1),
    Buffer.from(
      zip.toString('latin1').replaceAll('reader.json', '../bad.json'),
      'latin1',
    ),
    encodeReaderZip(config, {}),
    encodeReaderZip({ ...config, includeDownloads: true }, data),
  ]) {
    expect(() => prepareReaderRestore(storage, bytes)).toThrow();
    expect(values.size).toBe(0);
  }
});

import { PluginRegistry } from '../src/plugin/pluginRegistry';
import { writePluginDebug, readPluginDebug } from '../src/plugin/pluginDebug';
import { stageSources } from '../src/storage/pluginBackup';
function sourceFixture() {
  const { storage } = setup(),
    registry = new PluginRegistry(storage);
  for (const id of ['one', 'two']) {
    registry.save({
      id,
      name: '源' + id,
      enabled: id === 'two',
      bundle: 'script-' + id,
      version: '1.2.3',
      sourceUrl: 'https://example.invalid/' + id,
    });
  }
  registry.reorder(['two', 'one']);
  writePluginDebug(storage, 'two', {
    url: 'https://example.invalid/debug',
    enabled: true,
  });
  storage.set('plugin-config:two', '{"test":1}');
  return exportReaderBackup(storage, true);
}
const inspect = async bundle => ({ uuid: bundle.slice('script-'.length) });
test('确认后才检查脚本，UUID 不一致不得提交，成功时恢复配置、排序与调试地址', async () => {
  const { storage, values } = setup();
  storage.set('plugin-config:old', '{"old":true}');
  const original = new Map(values);
  const plan = prepareReaderRestore(storage, sourceFixture(), true);
  expect(plan.sources).toEqual({ count: 2, enabled: 1 });
  expect(plan.commit).toThrow();
  await expect(
    plan.verifySources(async () => ({ uuid: 'wrong' })),
  ).rejects.toThrow();
  expect(plan.commit).toThrow();
  expect(values).toEqual(original);
  await plan.verifySources(inspect);
  plan.commit();
  const registry = new PluginRegistry(storage);
  expect(registry.list().map(i => i.id)).toEqual(['two', 'one']);
  expect(registry.get('two')).toMatchObject({
    name: '源two',
    enabled: true,
    bundle: 'script-two',
    sourceUrl: 'https://example.invalid/two',
  });
  expect(registry.get('one').enabled).toBe(false);
  expect(readPluginDebug(storage, 'two')).toEqual({
    enabled: true,
    url: 'https://example.invalid/debug',
  });
  expect(storage.getString('plugin-config:old')).toBeUndefined();
  expect(storage.getString('plugin-config:two')).toBe('{"test":1}');
});
test('选择保留图源或导入旧阅读包不会清理图源', () => {
  for (const [zip, enabled] of [
    [sourceFixture(), false],
    [fixture(), true],
  ]) {
    const { storage } = setup();
    storage.set('plugin-config:keep', '{"keep":true}');
    const plan = prepareReaderRestore(storage, zip, enabled);
    expect(plan.sources).toBeNull();
    plan.commit();
    expect(storage.getString('plugin-config:keep')).toBe('{"keep":true}');
  }
});
test('检查期间配置发生变化时整批取消，包括阅读记录', async () => {
  const { storage } = setup();
  storage.set(key, JSON.stringify(history));
  const plan = prepareReaderRestore(storage, sourceFixture(), true);
  await plan.verifySources(inspect);
  storage.set('plugin-config:new', '{}');
  expect(plan.commit).toThrow();
  expect(storage.getString(key)).toBe(JSON.stringify(history));
  expect(new PluginRegistry(storage).list()).toHaveLength(0);
});
test('原版软删除和本地漫画不注册，重复 UUID、无效地址和非对象配置均拒绝', () => {
  const { data } = decodeReaderZip(sourceFixture());
  const [one] = data.pluginInfo;
  const extra = [
    { uuid: 'zephyr_local_comic' },
    { uuid: 'gone', isDeleted: true },
  ];
  expect(
    stageSources({ ...data, pluginInfo: [...data.pluginInfo, ...extra] }).count,
  ).toBe(2);
  for (const patch of [
    { pluginInfo: [one, { ...one, uuid: '(one)' }] },
    { pluginInfo: [{ ...one, debugUrl: 'file:///test' }] },
    { pluginConfig: [{ name: 'one', config: '[]' }] },
    { pluginInfo: [{ ...one, getInfoJson: '{"uuid":"two"}' }] },
  ]) {
    expect(() => stageSources({ ...data, ...patch })).toThrow();
  }
});
test('原版双表结构通过选择性恢复，缺失更新时间或来源网址不阻止装载', async () => {
  const { data, config } = decodeReaderZip(sourceFixture());
  delete config.scope;
  data.pluginInfo.forEach(item => {
    delete item.sourceUrl;
    item.sortOrder = null;
  });
  const zip = Buffer.from(
    encodeReaderZip(config, data)
      .toString('latin1')
      .replaceAll('reader.json', 'config.json'),
    'latin1',
  );
  const { storage } = setup(),
    plan = prepareReaderRestore(storage, zip, true);
  await plan.verifySources(inspect);
  plan.commit();
  expect(new PluginRegistry(storage).list().map(i => i.id)).toEqual([
    'one',
    'two',
  ]);
});
