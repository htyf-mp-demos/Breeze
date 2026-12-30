import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadGroups } from '../src/reader/downloadGroups.ts';
const task = (source, id, title, state, name) => ({
  source,
  comicId: id,
  title,
  state,
  chapter: { name },
});
const tasks = [
  task('a', '1', 'B', 'queued', 'First'),
  task('b', '1', 'B', 'queued', 'Second'),
  task('a', '2', 'A', 'failed', 'Last'),
  task('a', '1', 'B', 'downloading', 'Part'),
];
test('同漫画跨图源隔离、活动任务置顶、章节按入队顺序切换', () => {
  const groups = downloadGroups(tasks, '', 'oldest');
  assert.deepEqual(
    groups.map(g => g.items.length),
    [2, 1, 1],
  );
  assert.equal(groups[0].items[0], tasks[3]);
  assert.deepEqual(
    downloadGroups(tasks, '', 'newest').map(g => g.title),
    ['B', 'A', 'B'],
  );
  assert.deepEqual(
    downloadGroups(tasks, '', 'title').map(g => g.title),
    ['B', 'A', 'B'],
  );
  assert.equal(tasks[0].chapter.name, 'First');
});
test('按漫画和章节名称过滤，分组取消快照只含搜索结果', () => {
  assert.deepEqual(downloadGroups(tasks, ' FIRST ', 'oldest')[0].items, [
    tasks[0],
  ]);
  assert.equal(downloadGroups(tasks, 'b', 'oldest').length, 2);
  assert.deepEqual(downloadGroups(tasks, 'missing', 'title'), []);
});
