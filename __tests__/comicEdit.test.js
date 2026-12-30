import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { ComicEditScreen } from '../src/reader/ComicEditScreen';
import { DetailTools } from '../src/reader/DetailTools';
import { OfflineLibrary } from '../src/reader/offlineLibrary';
import { editLocked, applyComicEdit } from '../src/reader/comicEdit';
import { comicImportJournalKey } from '../src/reader/comicImportTransactionAdapter';
import { writeComicZip } from '../src/storage/comicExport';
import Zip from 'adm-zip';
jest.mock('react-native', () => ({
  FlatList: 'FlatList',
  View: 'View',
  Text: 'Text',
  Pressable: 'Pressable',
  Image: 'Image',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  useWindowDimensions: () => ({ width: 390, height: 844 }),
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
  InTreeOverlay: ({ children }) => children,
}));
const source = 'p',
  comicId = 'c',
  key = 'reader-download:v1:["p","c"]';
function setup() {
  const chapters = ['a', 'b'].map((id, i) => ({
    chapter: {
      id,
      storageId: 'stored' + id,
      name: id,
      order: i + 1,
      groupTitle: 'v',
      extern: {},
    },
    snapshot: {
      epId: id,
      epName: id,
      length: 2,
      docs: [1, 2].map(n => ({
        id,
        path: id + n + '.png',
        storageChapterId: 'stored' + id,
        extern: {},
      })),
    },
  }));
  const store = new Map([
    [
      key,
      JSON.stringify({
        source,
        comicId,
        title: '测试',
        chapters,
        extra: 'keep',
        updatedAt: '2026-03-01T00:00:00Z',
      }),
    ],
  ]);
  const lib = new OfflineLibrary({
    getString: k => store.get(k),
    set: (k, v) => store.set(k, v),
  });
  return { store, lib, get: () => lib.get(source, comicId) };
}
test('离线编辑后重开及导出保留文件身份、章节分卷、页序和原下载时间', async () => {
  const { lib, get, store } = setup(),
    original = get();
  for (const edit of [
    { kind: 'title', value: ' B ' },
    { kind: 'volume', chapter: 1, value: ' V2 ' },
    { kind: 'chapter', chapter: 1, value: ' 下 ' },
    { kind: 'chapters', from: 1, to: 0 },
    { kind: 'images', chapter: 0, from: 1, to: 0 },
  ])
    lib.edit(get(), edit);
  const result = get();
  expect(JSON.parse(store.get(key)).extra).toBe('keep');
  expect(result.downloadedAt).toBe(original.downloadedAt);
  expect(result.title).toBe('B');
  expect(result.chapters.map(c => c.chapter.order)).toEqual([1, 2]);
  expect(result.chapters[0].chapter).toMatchObject({
    id: 'b',
    name: '下',
    groupTitle: 'V2',
    storageId: 'storedb',
  });
  expect(result.chapters[0].snapshot.epName).toBe('下');
  expect(original.chapters[0].chapter.id).toBe('a');
  const output = [];
  await writeComicZip(
    result,
    async () => ({ size: 4, read: async () => Buffer.from('89504e47', 'hex') }),
    async bytes => output.push(bytes),
  );
  const z = new Zip(Buffer.concat(output)),
    info = JSON.parse(z.readAsText('original_comic_info.json'));
  expect(info.comicInfo.title).toBe('B');
  expect(info.extern.downloadChapters[0].images.map(p => p.path)).toEqual([
    'b2.png',
    'b1.png',
  ]);
  expect(z.getEntry('1.下/1.png')).toBeTruthy();
});
test('过期、损坏、导入中、非法变更均不覆盖现有下载', () => {
  const { get, lib, store } = setup(),
    initial = get(),
    edit = { kind: 'title', value: 'new' };
  lib.edit(initial, edit);
  const raw = store.get(key);
  expect(() => lib.edit(initial, edit)).toThrow('changed');
  expect(() =>
    lib.edit(get(), { kind: 'chapter', chapter: 0, value: ' ' }),
  ).toThrow();
  expect(() =>
    lib.edit(get(), { kind: 'images', chapter: 0, from: 0, to: 10 }),
  ).toThrow();
  store.set(comicImportJournalKey(initial), 'pending');
  expect(() => lib.edit(get(), edit)).toThrow('Import');
  expect(store.get(key)).toBe(raw);
  store.delete(comicImportJournalKey(initial));
  const data = JSON.parse(raw);
  data.chapters.push(null);
  store.set(key, JSON.stringify(data));
  expect(() => lib.edit(get(), edit)).toThrow('Damaged');
  expect(JSON.parse(store.get(key)).chapters).toHaveLength(3);
});
test('编辑锁只匹配同图源、同漫画的未完成任务', () => {
  const comic = setup().get();
  expect(
    editLocked(comic, [
      { source: 'x', comicId },
      { source, comicId: 'other' },
    ]),
  ).toBe(false);
  expect(editLocked(comic, [{ source, comicId, state: 'failed' }])).toBe(true);
});
const press = async (tree, label) =>
  act(async () =>
    tree.root
      .findAllByType('Pressable')
      .find(node => node.props.accessibilityLabel === label)
      .props.onPress(),
  );
test('顶栏的在线菜单不提供下载专用操作，离线菜单可编辑导出且点选后自动关闭', async () => {
  const props = { onHome: jest.fn(), onFollow: jest.fn() },
    onEdit = jest.fn(),
    onExport = jest.fn();
  let tree;
  await act(async () => {
    tree = Renderer.create(<DetailTools {...props} />);
  });
  await press(tree, '首页');
  await press(tree, '追更');
  await press(tree, '更多');
  const menu = () =>
    tree.root
      .findAllByType('Pressable')
      .filter(p => p.props.accessibilityRole === 'menuitem')
      .map(p => p.props.accessibilityLabel);
  expect(menu()).toEqual(['追更']);
  expect(props.onHome).toHaveBeenCalled();
  expect(props.onFollow).toHaveBeenCalled();
  await press(tree, '关闭');
  await act(async () =>
    tree.update(
      <DetailTools {...props} following onEdit={onEdit} onExport={onExport} />,
    ),
  );
  await press(tree, '更多');
  expect(menu()).toEqual(['取消追更', '编辑漫画', '导出漫画']);
  await press(tree, '编辑漫画');
  expect(menu()).toEqual([]);
  expect(onEdit).toHaveBeenCalled();
  await press(tree, '更多');
  await press(tree, '导出漫画');
  expect(onExport).toHaveBeenCalled();
  expect(menu()).toEqual([]);
  await act(async () => tree.unmount());
});
test('编辑页拦截空标题，成功后刷新，提交前再次检查下载锁', async () => {
  const { get } = setup(),
    save = jest.fn(async (item, edit) => applyComicEdit(item, edit));
  let tree,
    locked = false;
  await act(async () => {
    tree = Renderer.create(
      <ComicEditScreen
        load={get}
        save={save}
        locked={() => locked}
        header={() => null}
        cover={() => null}
      />,
    );
  });
  const edit = async value =>
    act(async () =>
      tree.root.findByType('TextInput').props.onChangeText(value),
    );
  await press(tree, '编辑');
  await edit(' ');
  await press(tree, '保存');
  expect(save).not.toHaveBeenCalled();
  await edit('新标题');
  await press(tree, '保存');
  expect(save).toHaveBeenCalledTimes(1);
  expect(
    tree.root.findAllByType('Text').some(x => x.props.children === '新标题'),
  ).toBe(true);
  await press(tree, '编辑');
  locked = true;
  await press(tree, '保存');
  expect(save).toHaveBeenCalledTimes(1);
  expect(
    tree.root
      .findAllByType('Text')
      .some(x => x.props.children === '暂时不能编辑'),
  ).toBe(true);
  await act(async () => tree.unmount());
});

const { replaceComicCover } = require('../src/reader/comicCoverEdit');
const coverId = 'a1b2c3d4-1234-4056-9812-bbddeeff0011';
function filesForCover() {
  const files = new Map([
    ['input', Buffer.from('89504e470d0a1a0a0000000d', 'hex')],
  ]);
  return {
    files,
    exists: async path => files.has(path),
    mkdir: async () => {},
    header: async path => files.get(path).toString('hex'),
    size: async path => files.get(path).length,
    copy: async (a, b) => files.set(b, files.get(a)),
    move: async (a, b) => {
      files.set(b, files.get(a));
      files.delete(a);
    },
    remove: async path => files.delete(path),
  };
}
test('从漫画页更换封面使用独立规范路径，旧封面在成功后清理', async () => {
  const fs = filesForCover(),
    { lib, get } = setup();
  await replaceComicCover(get(), 'input', '/downloads', coverId, fs, edit =>
    lib.edit(get(), edit),
  );
  const old = [...fs.files.keys()][1];
  expect(old).toMatch(/^\/downloads\/f_\d+\/f_\d+\/f_\d+\/f_\d+$/);
  expect(get().comicMetadata.cover).toEqual({
    id: 'local_cover_' + coverId,
    name: 'cover_' + coverId + '.png',
    path: 'cover_' + coverId + '.png',
    url: '',
    extern: { local: true, path: 'cover_' + coverId + '.png' },
  });
  const id = coverId.replace('a', 'd');
  await expect(
    replaceComicCover(get(), 'input', '/downloads', id, fs, () => {
      throw Error('conflict');
    }),
  ).rejects.toThrow('conflict');
  expect([...fs.files.keys()]).toEqual(['input', old]);
  await replaceComicCover(get(), 'input', '/downloads', id, fs, edit =>
    lib.edit(get(), edit),
  );
  expect(fs.files.has(old)).toBe(false);
  expect(fs.files.size).toBe(2);
  expect(fs.files.has('input')).toBe(true);
});
test('封面复制不完整或格式无效时不改记录，不残留临时文件', async () => {
  const fs = filesForCover(),
    { get } = setup(),
    commit = jest.fn();
  fs.copy = async (_, file) => fs.files.set(file, Buffer.alloc(1));
  await expect(
    replaceComicCover(get(), 'input', '/downloads', coverId, fs, commit),
  ).rejects.toThrow('Incomplete');
  fs.files.set('input', Buffer.alloc(14));
  await expect(
    replaceComicCover(get(), 'input', '/downloads', coverId, fs, commit),
  ).rejects.toThrow('Unsupported');
  expect([...fs.files.keys()]).toEqual(['input']);
  expect(commit).not.toHaveBeenCalled();
});
test('取消相册选择保留旧状态，漫画内页按章、页位置选作封面', async () => {
  const { get } = setup(),
    change = jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(get());
  let tree, tile;
  await act(async () => {
    tree = Renderer.create(
      <ComicEditScreen
        load={get}
        locked={() => false}
        header={() => null}
        cover={() => null}
        changeCover={change}
        resolve={async () => 'file:///local/page'}
      />,
    );
  });
  await press(tree, '更换封面');
  expect(change).toHaveBeenLastCalledWith(get(), undefined);
  await press(tree, '从漫画图片选择');
  const list = tree.root.findByType('FlatList');
  await act(async () => {
    tile = Renderer.create(
      list.props.renderItem({ index: 1, item: list.props.data[1] }),
    );
  });
  await press(tile, '2');
  expect(change).toHaveBeenLastCalledWith(get(), { chapter: 0, page: 1 });
  expect(
    tree.root
      .findAllByType('Text')
      .some(x => x.props.children === '封面已更新'),
  ).toBe(true);
  await act(async () => {
    tile.unmount();
    tree.unmount();
  });
});

const { editDownloadedPages } = require('../src/reader/comicPageEdit');
const { scanChapterArchive } = require('../src/reader/scanChapterArchive');
const { backupAssetPaths } = require('../src/storage/backupAssetPaths');
const {
  exportDownloads,
  stageDownloads,
} = require('../src/storage/offlineBackup');
function fixturePages() {
  const state = setup(),
    { store, get, lib } = state;
  const assets = new Map();
  let seq = 0;
  const ref = (item, page) =>
    backupAssetPaths({
      from: source,
      comicId,
      chapterId: item.snapshot.epId,
      storageChapterId: page.storageChapterId,
      path: page.path,
      isCover: false,
      jmDecoded: false,
    }).name;
  for (const item of get().chapters)
    for (const page of item.snapshot.docs)
      assets.set(ref(item, page), page.path);
  const files = {
    exists: async name => assets.has(name),
    locate: async ({ name }) => {
      if (!assets.has(name)) throw Error('Missing');
      return name;
    },
    copy: async (input, name) => {
      if (assets.has(name)) throw Error('Conflict');
      assets.set(name, assets.get(input) ?? input);
    },
    remove: async name => assets.delete(name),
    id: () => String(++seq),
  };
  const run = async (action, commit) => {
    const expected = get();
    return editDownloadedPages(
      expected,
      action,
      files,
      commit ?? (update => lib.edit(expected, update)),
    );
  };
  const backup = () =>
    stageDownloads(
      exportDownloads({
        getString: k => store.get(k),
        getAllKeys: () => [...store.keys()],
      }),
    );
  return { ...state, ref, assets, files, run, backup };
}
test('编辑删除最后章节保留漫画，新增空章可备份恢复，导入后更新页数', async () => {
  const { run, get, assets, backup } = fixturePages();
  await run({ kind: 'remove', chapter: 1 });
  await run({ kind: 'remove', chapter: 0 });
  expect(get().chapters).toEqual([]);
  expect(assets.size).toBe(0);
  expect(JSON.parse(backup().records.get(key)).editedEmpty).toBe(true);
  await run({ kind: 'add', value: ' 新章 ' });
  const empty = get().chapters[0];
  expect(empty.chapter.name).toBe('新章');
  expect(empty.snapshot.docs).toEqual([]);
  expect(
    JSON.parse(backup().records.get(key)).chapters[0].snapshot.docs,
  ).toEqual([]);
  await run({
    kind: 'photos',
    chapter: 0,
    photos: [
      { name: 'a.png', path: 'x' },
      { name: 'a.png', path: 'y' },
    ],
  });
  const next = get().chapters[0];
  expect(next.snapshot.docs.map(x => x.path)).toEqual(['a.png', 'a_1.png']);
  expect(next.snapshot.length).toBe(2);
  expect(next.snapshot.epPages).toBe('2');
  expect(next.chapter.extern.breezeEmpty).toBeUndefined();
  expect(backup().assets.size).toBe(2);
});
test('跨章移动按原图顺序追加，不覆盖目标同名图，批量删除保留空章', async () => {
  const { run, get, assets, ref } = fixturePages();
  await run({
    kind: 'photos',
    chapter: 1,
    photos: [{ name: 'a1.png', path: 'old' }],
  });
  await run({ kind: 'move', chapter: 0, target: 1, pages: [1, 0] });
  const [a, b] = get().chapters;
  expect(a.snapshot.docs).toEqual([]);
  expect(b.snapshot.docs.map(x => assets.get(ref(b, x)))).toEqual([
    'b1.png',
    'b2.png',
    'old',
    'a1.png',
    'a2.png',
  ]);
  expect(b.snapshot.docs[3].path).toBe('a1_1.png');
  expect(assets.size).toBe(5);
  await run({ kind: 'delete', chapter: 1, pages: [0, 1, 2, 3, 4] });
  expect(assets.size).toBe(0);
  expect(get().chapters).toHaveLength(2);
});
test('未提交不删源文件，第二张图片失败回滚，旧快照提交失败清理全部新增', async () => {
  const { run, get, assets, files } = fixturePages(),
    before = new Map(assets),
    old = get();
  const action = { kind: 'move', chapter: 0, target: 1, pages: [0, 1] };
  await expect(
    run(action, () => {
      throw Error('stale');
    }),
  ).rejects.toThrow('stale');
  expect(assets).toEqual(before);
  expect(get()).toEqual(old);
  const copy = files.copy;
  let count = 0;
  files.copy = async (...args) => {
    if (++count === 2) throw Error('full');
    await copy(...args);
  };
  await expect(run(action)).rejects.toThrow('full');
  expect(assets).toEqual(before);
  expect(get()).toEqual(old);
});
test('共享存储路径移动复用原图，最后一个引用删除后才清理', async () => {
  const { get, store, assets, run, files } = fixturePages();
  const record = get();
  record.chapters[1].chapter.storageId = 'storeda';
  record.chapters[1].snapshot.docs.push(record.chapters[0].snapshot.docs[0]);
  store.set(key, JSON.stringify(record));
  files.copy = jest.fn();
  await run({ kind: 'delete', chapter: 0, pages: [0] });
  expect(assets.size).toBe(4);
  await run({ kind: 'move', chapter: 0, target: 1, pages: [0] });
  expect(files.copy).not.toHaveBeenCalled();
  expect(assets.size).toBe(4);
  await run({ kind: 'remove', chapter: 1 });
  expect(assets.size).toBe(0);
});
test('章节压缩包按卷与数字排序，排除封面，散图置后，过滤隐藏文件', async () => {
  const scan = names => scanChapterArchive('/cache', names, '书', '未分类');
  const chapters = scan([
    'cover.jpg',
    '卷/10/2.png',
    '卷/2/10.png',
    '卷/2/1.png',
    '__MACOSX/side.png',
    '.hidden.png',
    '3.jpg',
  ]);
  expect(chapters.map(c => [c.volume, c.name])).toEqual([
    ['卷', '2'],
    ['卷', '10'],
    ['', '未分类'],
  ]);
  expect(chapters[0].photos.map(p => p.name)).toEqual(['1.png', '10.png']);
  const { run, get } = fixturePages();
  await run({ kind: 'archive', chapters });
  expect(get().chapters[2].chapter.groupTitle).toBe('卷');
  expect(get().chapters[2].snapshot.docs.map(d => d.originalName)).toEqual([
    '1.png',
    '10.png',
  ]);
  expect(() => scan(['../x.png'])).toThrow();
  expect(() => scan(['cover.jpg'])).toThrow();
  expect(() => scan(['1.jpg', '2.zip'])).toThrow();
});
test('章节标签新增、导入图片选择目标、长按全选移动并确认删除', async () => {
  const { get, run } = fixturePages();
  let tree, tile;
  const save = jest.fn(async (_, action) =>
    action.kind === 'photos' ? null : run(action),
  );
  await act(async () => {
    tree = Renderer.create(
      <ComicEditScreen
        load={get}
        locked={() => false}
        header={() => null}
        cover={() => null}
        pageEdit={save}
        resolve={async () => 'file:///local/page'}
      />,
    );
  });
  await press(tree, '章节');
  await press(tree, '新增章节');
  await act(async () =>
    tree.root.findByType('TextInput').props.onChangeText('第三章'),
  );
  await press(tree, '保存');
  expect(get().chapters).toHaveLength(3);
  await press(tree, '导入图片');
  await press(tree, '导入到第三章');
  expect(save.mock.calls.at(-1)[1]).toEqual({ kind: 'photos', chapter: 2 });
  await press(tree, '图片');
  await press(tree, 'a');
  const render = async () => {
    const list = tree.root.findByType('FlatList');
    await act(async () => {
      tile = Renderer.create(
        list.props.renderItem({ index: 0, item: list.props.data[0] }),
      );
    });
    await act(async () =>
      tile.root.findByType('Pressable').props.onLongPress(),
    );
    await act(async () => tile.unmount());
  };
  await render();
  await press(tree, '全选');
  await press(tree, '移动到章节');
  await press(tree, '移动到第三章');
  expect(get().chapters[2].snapshot.docs).toHaveLength(2);
  await press(tree, '第三章');
  await render();
  await press(tree, '删除');
  await press(tree, '取消');
  expect(get().chapters[2].snapshot.docs).toHaveLength(2);
  await press(tree, '删除');
  await press(tree, '确认删除');
  expect(get().chapters[2].snapshot.docs).toHaveLength(1);
  await act(async () => tree.unmount());
});

test('空章节导出再导入时不能从下一个章节误取图片', async () => {
  const { run, get } = fixturePages();
  await run({ kind: 'delete', chapter: 0, pages: [0, 1] });
  const output = [];
  await writeComicZip(
    get(),
    async () => ({ size: 4, read: async () => Buffer.from('89504e47', 'hex') }),
    async bytes => output.push(bytes),
  );
  const z = new Zip(Buffer.concat(output)),
    names = z.getEntries().map(e => e.entryName);
  const plan = require('../src/reader/comicImportPlan').planComicImport(
    JSON.parse(z.readAsText('original_comic_info.json')),
    JSON.parse(z.readAsText('processed_comic_info.json')),
    names,
  );
  const { record } =
    require('../src/reader/comicImportWritePlan').planComicImportWrites(plan, {
      now: new Date(),
      jmDecoded: false,
      pathFor: ({ path }) => '/library/' + path,
    });
  expect(record.chapters.map(x => x.snapshot.docs.length)).toEqual([0, 2]);
  expect(record.chapters[1].snapshot.docs[0].path).toBe('b1.png');
});

test('嵌套 ZIP 和 CBZ 保留分卷，单目录使用压缩包名，保存完成才释放解压目录', async () => {
  const { withChapterArchive } = require('../src/reader/scanChapterArchive');
  const entries = [
    ['卷/10.cbz', '卷/2.zip', 'cover.png', '杂图.jpg'],
    ['页/10.jpg', '页/2.jpg'],
    ['1.png'],
  ];
  let id = 0;
  const removed = [];
  const fs = {
    createTempDirectory: async () => '/cache/' + id++,
    extract: async () => {},
    listFiles: async dir => entries[Number(dir.split('/').pop())],
    removeTempDirectory: async dir => removed.push(dir),
  };
  const result = await withChapterArchive(
    fs,
    'file',
    '书',
    '未分类',
    async chapters => {
      expect(removed).toEqual([]);
      return chapters;
    },
  );
  expect(result.map(x => [x.name, x.volume])).toEqual([
    ['2', '卷'],
    ['10', '卷'],
    ['未分类', ''],
  ]);
  expect(result[1].photos.map(x => x.name)).toEqual(['2.jpg', '10.jpg']);
  expect(removed).toEqual(['/cache/2', '/cache/1', '/cache/0']);
  expect(
    scanChapterArchive('/cache', ['内部目录/page.jpg'], '选中书名', '未分类')[0]
      .name,
  ).toBe('选中书名');
});
test('嵌套解压失败会清理每一级暂存，并且不写入书架', async () => {
  const { withChapterArchive } = require('../src/reader/scanChapterArchive');
  let id = 0;
  const removed = [],
    save = jest.fn();
  const fs = {
    createTempDirectory: async () => '/cache/' + id++,
    extract: async file => {
      if (file.endsWith('broken.cbz')) throw Error('damaged');
    },
    listFiles: async () => ['broken.cbz'],
    removeTempDirectory: async dir => removed.push(dir),
  };
  await expect(
    withChapterArchive(fs, 'file', '书', '未分类', save),
  ).rejects.toThrow('damaged');
  expect(removed).toEqual(['/cache/1', '/cache/0']);
  expect(save).not.toHaveBeenCalled();
});
