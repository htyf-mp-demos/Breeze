import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import Zip from 'adm-zip';
import { DownloadSwap, swapKey } from '../src/storage/downloadSwap';
import { stageDownloads, exportDownloads } from '../src/storage/offlineBackup';
import { openDownloadZip, writeDownloadZip } from '../src/storage/downloadZip';
import { DownloadQueue } from '../src/reader/downloadQueue';
import { OfflineLibrary } from '../src/reader/offlineLibrary';
import { RecoverableBatchStorage } from '../src/sync/recoverableBatch';
import {
  exportReaderBackup,
  prepareReaderRestore,
} from '../src/storage/readerBackup';
const id = '1481dca0-41a3-4f20-ab40-e0672641047f';
const time = '2026-01-02T00:00:00Z';
const comic = {
  source: 'p',
  comicId: 'c',
  title: '漫画',
  updatedAt: time,
  downloadedAt: time,
  comicMetadata: {
    description: '',
    cover: { path: 'cover.jpg' },
    creator: {},
    titleMeta: [],
    metadata: [],
  },
  chapters: [
    {
      chapter: {
        id: 'logical',
        requestId: 'request',
        storageId: 'stored',
        order: 2,
        name: 'chapter',
        groupTitle: 'group',
        extern: { page: 1 },
      },
      snapshot: {
        epId: 'chapter-api',
        epName: 'title',
        docs: [
          {
            id: 'one',
            path: 'image.jpg',
            fileServer: '',
            originalName: 'name',
            storageChapterId: 'stored',
            extern: {},
          },
          {
            id: 'missing',
            path: 'skip.png',
            storageChapterId: 'stored',
            extern: { downloadSkipped: true },
          },
        ],
      },
    },
  ],
};
const key = 'reader-download:v1:["p","c"]';
const img = Buffer.alloc(600000, 43);
function storage() {
  const m = new Map();
  return new RecoverableBatchStorage({
    getString: k => m.get(k),
    getAllKeys: () => [...m.keys()],
    set: (k, v) => m.set(k, v),
    remove: k => m.delete(k),
  });
}
function reader(bytes) {
  return {
    size: bytes.length,
    read: async (at, n) => bytes.subarray(at, at + n),
  };
}
async function fixture() {
  const s = storage();
  s.set(key, JSON.stringify(comic));
  const folder = {
    syncId: 'dl',
    parentSyncId: null,
    uniqueKey: '|下载|download',
    name: '下载',
    typeData: 'download',
    versionVectorJson: '{}',
    deletedAt: null,
    createdAt: 1,
    updatedAt: 2,
  };
  s.set(
    'reader:sync:folder-links:v1',
    JSON.stringify({ version: 1, folders: [folder], links: [] }),
  );
  const meta = exportReaderBackup(s, false, true, true);
  const { assets } = stageDownloads(exportDownloads(s));
  const chunks = [];
  await writeDownloadZip(
    meta,
    assets,
    async () => reader(img),
    async part => {
      chunks.push(part);
    },
  );
  return { assets, bytes: Buffer.concat(chunks), meta };
}
let temp, root, io, s, swap, q;
beforeEach(async () => {
  temp = (await fs.mkdtemp(tmpdir() + '/breeze-backup-')).replaceAll('\\', '/');
  root = temp + '/breeze/download';
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(root + '/old', 'old');
  s = storage();
  q = new DownloadQueue(s, jest.fn());
  io = {
    exists: async path => {
      try {
        await fs.stat(path);
        return true;
      } catch {
        return false;
      }
    },
    mkdir: path => fs.mkdir(path, { recursive: true }),
    move: fs.rename,
    append: fs.appendFile,
    remove: path => fs.rm(path, { recursive: true }),
  };
  swap = new DownloadSwap(s, io, root);
});
afterEach(async () => {
  if (
    temp &&
    temp.startsWith(tmpdir().replaceAll('\\', '/') + '/breeze-backup-')
  )
    await fs.rm(temp, { recursive: true, force: true });
});
async function plan(bytes) {
  return prepareReaderRestore(
    s,
    await openDownloadZip(reader(bytes)),
    false,
    true,
    q,
    { id, swap, idle: () => true },
  );
}
test('分块 ZIP 保留封面和正文，跳过 404，确认后替换下载目录和记录', async () => {
  const { bytes, assets } = await fixture();
  expect(assets.size).toBe(2);
  const independent = new Zip(bytes);
  expect(independent.test()).toBe(true);
  for (const name of assets)
    expect(independent.readFile(name).equals(img)).toBe(true);
  const restore = await plan(bytes);
  expect(restore.downloads).toEqual({ count: 1, files: 2 });
  expect(await fs.readFile(root + '/old', 'utf8')).toBe('old');
  await restore.commit();
  expect(await io.exists(root + '/old')).toBe(false);
  for (const name of assets)
    expect((await fs.readFile(root + name.slice(9))).equals(img)).toBe(true);
  expect(new OfflineLibrary(s).get('p', 'c').chapters[0].chapter).toMatchObject(
    comic.chapters[0].chapter,
  );
  expect(
    JSON.parse(s.getString('reader:sync:folder-links:v1')).folders[0].syncId,
  ).toBe('dl');
  expect(s.getString(swapKey)).toBe('');
});
test.each(['crc', 'space', 'rename', 'commit'])(
  '故障 %s 不覆盖旧文件及离线记录',
  async kind => {
    const { bytes } = await fixture();
    if (kind === 'crc') bytes[bytes.indexOf(img)] ^= 1;
    if (kind === 'space')
      io.append = async () => {
        throw Error('space');
      };
    if (kind === 'rename')
      io.move = async (a, b) => {
        if (a.endsWith('/stage')) throw Error('rename');
        await fs.rename(a, b);
      };
    if (kind === 'commit')
      s.commitRestore = () => {
        throw Error('commit');
      };
    const restore = await plan(bytes);
    await expect(restore.commit()).rejects.toThrow();
    expect(s.getString(key)).toBeUndefined();
    expect(s.getString(swapKey)).toBe('');
    expect(await fs.readFile(root + '/old', 'utf8')).toBe('old');
  },
);
test('中断后按持久化提交状态选择回滚或完成', async () => {
  const base = root + '-restore-' + id;
  await io.mkdir(base);
  await io.move(root, base + '/old');
  await io.mkdir(root);
  await fs.writeFile(root + '/new', 'new');
  s.set(swapKey, JSON.stringify({ id, phase: 'switching', hadOld: true }));
  await swap.recover();
  expect(await fs.readFile(root + '/old', 'utf8')).toBe('old');
  await io.mkdir(base);
  await io.move(root, base + '/old');
  await io.mkdir(root);
  await fs.writeFile(root + '/new', 'new');
  s.set(swapKey, JSON.stringify({ id, phase: 'committed', hadOld: true }));
  await swap.recover();
  expect(await fs.readFile(root + '/new', 'utf8')).toBe('new');
  expect(await io.exists(base)).toBe(false);
});
test('拒绝缺文件、越界目录和不可信事务 ID', async () => {
  const { bytes, meta } = await fixture();
  await expect(plan(meta)).rejects.toThrow('Missing download image');
  const altered = Buffer.from(
    bytes.toString('latin1').replaceAll('downloads/f_', 'downloads/..'),
    'latin1',
  );
  await expect(plan(altered)).rejects.toThrow();
  s.set(
    swapKey,
    JSON.stringify({ id: '../../', phase: 'committed', hadOld: true }),
  );
  await expect(swap.recover()).rejects.toThrow();
  expect(await fs.readFile(root + '/old', 'utf8')).toBe('old');
});

test('下载备份的原版目录映射、双向文件进度与脚本不受信任的存储路径', async () => {
  const { bytes } = await fixture();
  const raw = Buffer.from(
    bytes.toString('latin1').replaceAll('reader.json', 'config.json'),
    'latin1',
  );
  const archive = await openDownloadZip(reader(raw));
  const data = archive.data.unifiedComicDownload[0];
  data.storageRoot = '../../not-a-path';
  const { assets } = stageDownloads([data]);
  for (const name of assets)
    expect(
      archive.has(name.replace('downloads/', 'downloads/jm-decoder-v2/')),
    ).toBe(true);
  const restore = prepareReaderRestore(s, archive, false, false, q, {
    id,
    swap,
    idle: () => true,
  });
  const progress = jest.fn();
  await restore.commit(() => true, progress);
  expect(progress.mock.calls).toEqual([
    [1, 2],
    [2, 2],
  ]);
  expect(s.getString(key)).not.toContain('not-a-path');
});
test('复制期间退出时完整回滚，旧下载目录可继续读取', async () => {
  const { bytes } = await fixture();
  const restore = await plan(bytes);
  let current = true;
  await expect(
    restore.commit(
      () => current,
      () => {
        current = false;
      },
    ),
  ).rejects.toThrow('cancelled');
  expect(await fs.readFile(root + '/old', 'utf8')).toBe('old');
  expect(s.getString(swapKey)).toBe('');
});

import {
  backupAssetPaths,
  locateBackupFile,
  validLegacyAsset,
} from '../src/storage/backupAssetPaths';
import { encodeAssetPath as hash } from '../src/reader/encodeAssetPath';

function nativeZip(files) {
  const zip = new Zip();
  const put = (name, value) => {
    zip.addFile(name, Buffer.from(value));
    zip.getEntry(name).header.method = 0;
  };
  const store = storage();
  store.set(key, JSON.stringify(comic));
  const meta = new Zip(exportReaderBackup(store, false, true, true));
  const config = JSON.parse(meta.readAsText('reader.json'));
  delete config.scope;
  const data = JSON.parse(meta.readAsText('objectbox.json'));
  const row = data.unifiedComicDownload[0],
    chapters = JSON.parse(row.chapters);
  delete chapters[0].epId;
  chapters[0].images[0].path = 'nested/image.jpg';
  row.chapters = JSON.stringify(chapters);
  put('config.json', JSON.stringify(config));
  put('objectbox.json', JSON.stringify(data));
  for (const [name, value] of files) put(name, value);
  return zip.toBuffer();
}
const pageInput = {
  from: 'p',
  comicId: 'c',
  chapterId: 'logical',
  storageChapterId: 'stored',
  path: 'nested/image.jpg',
  isCover: false,
  jmDecoded: false,
};
const pagePaths = backupAssetPaths(pageInput);
const coverPaths = backupAssetPaths({
  ...pageInput,
  isCover: true,
  path: 'cover.jpg',
  chapterId: '',
  storageChapterId: '',
});
test('旧图片路径依次匹配规范路径、旧哈希、原路径哈希加扩展名和安全文件名', async () => {
  expect(pagePaths.legacy).toEqual(
    ['stored', 'logical'].flatMap(ch => [
      'downloads/p/original/' +
        hash('c') +
        '/' +
        hash(ch) +
        '/' +
        hash('nested_image.jpg'),
      'downloads/p/original/' +
        hash('c') +
        '/' +
        hash(ch) +
        '/' +
        hash('nested/image.jpg') +
        '.jpg',
      'downloads/p/original/c/' + ch + '/nested_image.jpg',
    ]),
  );
  expect(coverPaths.legacy.at(-1)).toBe('downloads/p/original/c/cover.jpg');
  const map = new Map([[pagePaths.name, pagePaths.legacy]]);
  const order = [pagePaths.name, ...pagePaths.legacy];
  for (let i = 0; i < order.length; i++) {
    const visited = [];
    expect(
      await locateBackupFile(pagePaths.name, map, async name => {
        visited.push(name);
        return order.indexOf(name) >= i;
      }),
    ).toBe(order[i]);
    expect(visited).toEqual(order.slice(0, i + 1));
  }
  await expect(
    locateBackupFile(pagePaths.name, map, async () => false),
  ).rejects.toThrow('Missing download image');
});
test.each([0, 1, 2, 3, 4, 5])(
  '旧图片布局 %i 导入后落在规范目录，旧封面不含章节目录',
  async index => {
    const restore = await plan(
      nativeZip([
        [pagePaths.legacy[index], 'page'],
        [coverPaths.legacy[index % 3], 'cover'],
      ]),
    );
    await restore.commit();
    expect(await fs.readFile(root + pagePaths.name.slice(9), 'utf8')).toBe(
      'page',
    );
    expect(await fs.readFile(root + coverPaths.name.slice(9), 'utf8')).toBe(
      'cover',
    );
    expect(await io.exists(root + '/p/original')).toBe(false);
    expect(new OfflineLibrary(s).get('p', 'c').chapters[0].snapshot.epId).toBe(
      'logical',
    );
  },
);
test('新旧并存优先规范版本且不降级读取损坏的规范文件', async () => {
  const bytes = nativeZip([
    [pagePaths.name, 'preferred'],
    [pagePaths.legacy[0], 'fallback'],
    [coverPaths.name, 'cover'],
  ]);
  const broken = Buffer.from(bytes);
  broken[broken.indexOf('preferred')] ^= 1;
  const invalid = await plan(broken);
  await expect(invalid.commit()).rejects.toThrow();
  expect(await fs.readFile(root + '/old', 'utf8')).toBe('old');
  await (await plan(bytes)).commit();
  expect(await fs.readFile(root + pagePaths.name.slice(9), 'utf8')).toBe(
    'preferred',
  );
});
test('旧路径拒绝越界段、反斜线、跨图源身份和绝对路径', async () => {
  for (const bad of [
    'downloads/a/original/../test.png',
    'downloads/a/original/c/back\\slash.png',
    '/downloads/a/original/c/test.png',
    'downloads/other/not-original/c/test.png',
  ])
    expect(validLegacyAsset(bad)).toBe(false);
  for (const from of ['../other', 'a/../other', '/downloads/x', 'x\\y'])
    expect(backupAssetPaths({ ...pageInput, from }).legacy).toEqual([]);
  const calls = [];
  await expect(
    locateBackupFile(
      pagePaths.name,
      new Map([[pagePaths.name, ['downloads/p/original/../x']]]),
      async name => {
        calls.push(name);
        return false;
      },
    ),
  ).rejects.toThrow();
  expect(calls).toEqual([pagePaths.name]);
});

const {
  writeComicZip,
  exportComics,
  exportName,
} = require('../src/storage/comicExport');
const { planComicImport } = require('../src/reader/comicImportPlan');
test('漫画 ZIP 通过真实导入计划回读中文章节、封面、分块图和三种章节标识', async () => {
  const output = [];
  const image = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), img]);
  const open = jest.fn(async () => ({
    size: image.length,
    read: async (i, n) => image.subarray(i, i + n),
  }));
  const item = JSON.parse(JSON.stringify(comic));
  item.chapters[0].chapter.name = '../测试/章';
  item.chapters[0].snapshot.docs.reverse();
  await writeComicZip(item, open, async bytes => output.push(bytes));
  expect(open).toHaveBeenCalledTimes(2);
  const zip = new Zip(Buffer.concat(output));
  const names = zip.getEntries().map(e => e.entryName);
  expect(names).toEqual([
    'original_comic_info.json',
    'processed_comic_info.json',
    'cover.png',
    '测试_章/1.png',
  ]);
  expect(zip.readFile(names[3]).equals(image)).toBe(true);
  const sourcePages = JSON.parse(zip.readAsText(names[0])).extern.downloadChapters[0].images;
  expect(sourcePages.map(page => page.path)).toEqual(['image.jpg']);
  const plan = planComicImport(
    JSON.parse(zip.readAsText(names[0])),
    JSON.parse(zip.readAsText(names[1])),
    names,
  );
  expect(plan.chapters[0].chapter).toMatchObject({
    id: 'logical',
    requestId: 'request',
    storageId: 'stored',
  });
  expect(plan.chapters[0].images.map(i => i.originalPath)).toEqual([
    'image.jpg',
  ]);
  expect(plan.cover.originalPath).toBe('cover.jpg');
  expect(exportName(' ../A<> / B? ')).toBe('A_B');
  expect(exportName('...')).toBe('comic');
});
test('漫画缺图时拒绝生成不完整的 ZIP，单本失败后继续，用户取消后停止', async () => {
  const append = jest.fn();
  await expect(
    writeComicZip(
      comic,
      async () => {
        throw Error('Missing download image');
      },
      append,
    ),
  ).rejects.toThrow('Missing download image');
  expect(append).not.toHaveBeenCalled();
  const save = jest
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(false);
  expect(await exportComics([comic, comic, comic, comic], save)).toEqual({
    saved: 1,
    failed: 1,
    cancelled: true,
  });
  expect(save).toHaveBeenCalledTimes(3);
});
