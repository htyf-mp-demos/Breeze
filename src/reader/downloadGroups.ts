import type { DownloadTask } from './downloadQueue';

export type TaskSort = 'oldest' | 'newest' | 'title';
export type DownloadGroup = {
  key: string;
  title: string;
  items: DownloadTask[];
  active: boolean;
};

/** 同名漫画按图源和漫画 ID 隔离。按源端顺序先筛选章节，再分组。 */
export function downloadGroups(
  tasks: readonly DownloadTask[],
  query: string,
  order: TaskSort,
) {
  const text = query.trim().toLowerCase();
  const filtered = tasks.filter(
    t =>
      !text ||
      t.title.toLowerCase().includes(text) ||
      t.chapter.name.toLowerCase().includes(text),
  );
  // RN 队列保留入队顺序，等价于本地自增任务 ID。
  if (order === 'newest') filtered.reverse();
  filtered.sort((a, b) => {
    const active =
      Number(b.state === 'downloading') - Number(a.state === 'downloading');
    if (active || order !== 'title') return active;
    const x = a.title.toLowerCase(),
      y = b.title.toLowerCase();
    return x === y ? 0 : x < y ? -1 : 1;
  });
  const groups = new Map<string, DownloadGroup>();
  for (const task of filtered) {
    const key = JSON.stringify([task.source, task.comicId]);
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        title: task.title,
        active: task.state === 'downloading',
        items: [],
      };
      groups.set(key, group);
    }
    group.items.push(task);
  }
  return [...groups.values()];
}
