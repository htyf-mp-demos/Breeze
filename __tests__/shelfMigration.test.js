import { FolderShelfStore } from '../src/reader/folderShelfStore';
import { queryFavoriteShelf } from '../src/reader/favoriteShelfQuery';
import { queryDownloadShelf } from '../src/reader/downloadShelfQuery';
import { planDownloadShelfDeletion } from '../src/reader/downloadShelfDeletePlan';
import { folderContents, targetRows } from '../src/reader/FolderChoices';
import {
  readShelfDisplay,
  saveShelfDisplay,
  shelfGrid,
} from '../src/reader/shelfDisplay';
import { shelfDragStep, shelfRange } from '../src/reader/shelfDrag';
import { capsuleRightInset } from '../src/ui/capsule';
import { filterSearchHistory } from '../src/plugin/filterSearchHistory';
import {
  chapterPickerRows,
  chapterPickerCurrentRow,
} from '../src/reader/chapterPickerRows';
jest.mock('../src/ui/SelectionSheet', () => ({ SelectionSheet: () => null }));
jest.mock('react-native', () => ({}));

function fixture() {
  const data = new Map();
  let n = 0;
  const storage = {
    getString: key => data.get(key),
    set: (key, value) => data.set(key, value),
  };
  const store = new FolderShelfStore(
    storage,
    'device',
    () => String(++n),
    () => ++n,
  );
  return { store, storage };
}
const comic = id => ({
  source: 's',
  comicId: id,
  title: '漫画' + id,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
});
test.each(['favorite', 'download'])(
  '%s 解散同级文件夹，保留同名子树和父级既有引用',
  type => {
    const { store } = fixture();
    const a = store.create(type, null, 'A'),
      b = store.create(type, null, 'B');
    const nested = store.create(type, a.syncId, 'B');
    store.addComic(type, null, 's:x');
    store.addComic(type, a.syncId, 's:x');
    store.addComic(type, a.syncId, 's:y');
    store.addComic(type, nested.syncId, 's:z');
    expect(() =>
      store.dissolveFolders(type, null, [a.syncId, nested.syncId]),
    ).toThrow();
    expect(store.links(type, a.syncId)).toHaveLength(2);
    store.dissolveFolders(type, null, [a.syncId]);
    expect(store.children(type).map(f => f.name)).toEqual(['B (2)', 'B']);
    expect(
      store
        .links(type)
        .map(l => l.comicUniqueKey)
        .sort(),
    ).toEqual(['s:x', 's:y']);
    expect(store.links(type, nested.syncId)[0].comicUniqueKey).toBe('s:z');
    expect(store.links(type, b.syncId)).toHaveLength(0);
  },
);
test.each(['favorite', 'download'])(
  '%s 平铺去重、仅根搜索、无显式链接、复制及移动',
  type => {
    const { store } = fixture(),
      a = store.create(type, null, 'A'),
      b = store.create(type, null, 'B');
    const query = type === 'favorite' ? queryFavoriteShelf : queryDownloadShelf;
    const all = [comic('x'), comic('y')];
    store.addComic(type, a.syncId, 's:x');
    store.addComic(type, b.syncId, 's:x');
    const visible = (mode, keyword = '') =>
      query(
        all,
        store.allLinks(type),
        null,
        keyword,
        'dd',
        () => undefined,
        [],
        mode,
      )
        .map(c => c.comicId)
        .sort();
    expect(visible('flat')).toEqual(['x', 'y']);
    expect(visible('root', '漫画')).toEqual(['y']);
    store.transferFlat(type, [comic('y')], [a.syncId], 'copy');
    expect(visible('root')).toEqual(['y']);
    store.transferFlat(type, [comic('x')], [null, b.syncId], 'move');
    expect(visible('root')).toEqual(['x', 'y']);
    expect(store.links(type, a.syncId).map(l => l.comicUniqueKey)).toEqual([
      's:y',
    ]);
  },
);
test('下载删除计划区分移除根链接与平铺删除所有位置', () => {
  const { store } = fixture(),
    a = store.create('download', null, 'A');
  store.addComic('download', null, 's:x');
  store.addComic('download', a.syncId, 's:x');
  const plan = allLocations =>
    planDownloadShelfDeletion([a], store.allLinks('download'), [comic('x')], {
      from: null,
      folderIds: [],
      comics: [comic('x')],
      allLocations,
    });
  expect(plan(false).orphanComics).toHaveLength(0);
  expect(plan(true).orphanComics).toHaveLength(1);
});
test('目录目标搜索匹配繁简路径并排除自身及后代，封面只列直属漫画', () => {
  const { store } = fixture(),
    a = store.create('favorite', null, '漫畫'),
    b = store.create('favorite', a.syncId, 'ABC');
  store.addComic('favorite', a.syncId, 's:x');
  store.addComic('favorite', a.syncId, 's:y');
  expect(targetRows(store.folders('favorite'), [], '漫画/ab')).toEqual([
    { id: b.syncId, label: '漫畫 / ABC' },
  ]);
  expect(targetRows(store.folders('favorite'), [a.syncId], '')).toEqual([]);
  const group = folderContents(
    [comic('x'), comic('y')],
    store.allLinks('favorite'),
  ).get(a.syncId);
  expect(Array.from(group.keys())).toEqual(['s:y', 's:x']);
  store.setFolderCover('favorite', a.syncId, 's:x');
  expect(store.folderCover('favorite', a.syncId)).toBe('s:x');
  expect(() => store.setFolderCover('favorite', b.syncId, 's:x')).toThrow();
  store.setFolderCover('favorite', a.syncId);
  expect(store.folderCover('favorite', a.syncId)).toBeUndefined();
});
test('设备列数与两种书架模式独立，详情及平板保留默认尺寸', () => {
  const { storage } = fixture();
  saveShelfDisplay(storage, 'download', 'root', 4);
  saveShelfDisplay(storage, 'favorite', 'flat');
  saveShelfDisplay(storage, 'history', 'tree');
  expect(readShelfDisplay(storage)).toEqual({
    download: 'root',
    favorite: 'flat',
    columns: 4,
  });
  const auto = { columns: 3, cardWidth: 110 };
  expect(shelfGrid(385, true, false, 4, auto)).toEqual({
    columns: 4,
    cardWidth: 80,
  });
  expect(shelfGrid(385, false, false, 4, auto)).toBe(auto);
  expect(shelfGrid(385, true, true, 4, auto)).toBe(auto);
});
test('拖选正反区间、撤销、边缘滚动与极小窗口', () => {
  const ids = ['A', 'B', 'C', 'D'],
    initial = new Set(['B']);
  expect([...shelfRange(ids, initial, 2, 0)].sort()).toEqual(['A', 'B', 'C']);
  expect([...shelfRange(ids, initial, 2, 2)]).toEqual(['B', 'C']);
  expect(shelfRange(ids, initial, 1, 3).size).toBe(0);
  expect([
    shelfDragStep(0, 600),
    shelfDragStep(590, 600),
    shelfDragStep(100, 600),
    shelfDragStep(10, 100),
  ]).toEqual([-56 * 0.23, 78 * 0.23, 0, 0]);
});
test('胶囊逻辑坐标仅影响相交行，旋转、无效值和隐藏状态不留空', () => {
  const row = { left: 0, right: 402, top: 58, bottom: 110 },
    capsule = { left: 286, right: 392, top: 67, bottom: 101 };
  expect(capsuleRightInset(row, capsule)).toBe(124);
  expect(capsuleRightInset({ ...row, right: 250 }, capsule)).toBe(0);
  expect(capsuleRightInset({ ...row, top: 120, bottom: 170 }, capsule)).toBe(0);
  expect(
    capsuleRightInset(
      { ...row, right: 874 },
      { ...capsule, left: 750, right: 864 },
    ),
  ).toBe(132);
  for (const value of [
    null,
    { ...capsule, left: NaN },
    { ...capsule, bottom: 0 },
  ])
    expect(capsuleRightInset(row, value)).toBe(0);
});
test('搜索历史前缀优先，同组保持顺序，繁简与大小写无关', () => {
  const history = ['有漫畫a', '漫画A', '漫畫a2', 'B'];
  expect(filterSearchHistory(history, ' 漫画a ')).toEqual([
    '漫画A',
    '漫畫a2',
    '有漫畫a',
  ]);
  expect(filterSearchHistory(history, '  ')).toBe(history);
});
test('章节先倒序再分组，跳转和当前行保持原索引', () => {
  const chapters = ['A', 'B', 'A', 'B'].map(groupTitle => ({ groupTitle }));
  const rows = chapterPickerRows(chapters, true);
  expect(
    rows.map(r => (r.kind === 'group' ? r.title : r.chapterIndex)),
  ).toEqual(['B', 3, 1, 'A', 2, 0]);
  expect(chapterPickerCurrentRow(rows, 2)).toBe(4);
  expect(chapterPickerRows(chapters.slice(0, 1), true)[0].chapterIndex).toBe(0);
});

test('多次渲染后拖选仍使用相同卡片引用并支持回拖',async()=>{
 const React=require('react'),{act,create}=require('react-test-renderer'),{useShelfDrag}=require('../src/reader/shelfDrag');
 global.IS_REACT_ACT_ENVIRONMENT=true;
 let handle,tree;
 const changes=[];
 function Harness(){
  const [value,set]=React.useState(new Set());
  handle=useShelfDrag(true,['A','B','C'],value,next=>{changes.push([...next]);set(next);});
  return null;
 }
 await act(async()=>{tree=create(<Harness/>);});
 const rect=(x,width,height)=>({measureInWindow:done=>done(x,0,width,height)});
 handle.host.current=rect(0,300,500);
 const first=handle.card(0);
 for(let i=0;i<3;i++)handle.card(i)(rect(100*i,100,150));
 const event=pageX=>({nativeEvent:{touches:[{}],identifier:1,pageX,pageY:90}});
 handle.handlers.onStartShouldSetResponderCapture(event(36));
 expect(handle.handlers.onMoveShouldSetResponderCapture(event(188))).toBe(true);
 await act(async()=>handle.handlers.onResponderGrant());
 expect(handle.card(0)).toBe(first);
 await act(async()=>handle.handlers.onResponderMove(event(260)));
 await act(async()=>handle.handlers.onResponderMove(event(30)));
 handle.handlers.onResponderRelease();
 expect(changes).toEqual([['A','B'],['A','B','C'],['A']]);
 await act(async()=>tree.unmount());
});
