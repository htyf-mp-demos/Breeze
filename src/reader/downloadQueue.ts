import type { OnlineChapter } from './chapterAdapter';
import type { OfflineComicMetadata } from './offlineLibrary';
import { PluginInvocationError } from '../plugin/bundleDispatcher';

function downloadErrorMessage(error: unknown): string {
  return error instanceof PluginInvocationError && error.rawMessage.trim()
    ? error.rawMessage
    : error instanceof Error
      ? error.message
      : String(error);
}

export type DownloadTaskState =
  'queued' | 'downloading' | 'failed' | 'cancelling';
export interface DownloadTask {
  source: string;
  comicId: string;
  title: string;
  comicMetadata?: OfflineComicMetadata;
  chapter: OnlineChapter;
  state: DownloadTaskState;
  done: number;
  total: number;
  error: string;
  cancelRequested?: boolean;
}
export type DownloadTaskInput = Pick<
  DownloadTask,
  'source' | 'comicId' | 'title' | 'chapter' | 'comicMetadata'
>;
/** 与源详情行一致：先查逻辑 ID，再查有效请求 ID。 */
export function findChapterDownloadTask(
  tasks: readonly DownloadTask[],
  source: string,
  comicId: string,
  chapter: OnlineChapter,
): DownloadTask | undefined {
  const candidates = tasks.filter(
    task => task.source === source && task.comicId === comicId,
  );
  return (
    candidates.find(task => task.chapter.id === chapter.id) ??
    candidates.find(
      task => task.chapter.id === (chapter.requestId?.trim() || chapter.id),
    )
  );
}
export function cancellableChapters(
  tasks: readonly DownloadTask[],
  source: string,
  comicId: string,
  chapters: readonly OnlineChapter[],
) {
  const byId = new Map(
    tasks
      .filter(task => task.source === source && task.comicId === comicId)
      .map(task => [task.chapter.id, task]),
  );
  const targets = new Set<DownloadTask>();
  for (const chapter of chapters) {
    const task =
      byId.get(chapter.id) ?? byId.get(chapter.requestId?.trim() || chapter.id);
    if (task?.state === 'queued' || task?.state === 'downloading')
      targets.add(task);
  }
  return [...targets];
}
type Storage = {
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
};
type Worker = (
  task: DownloadTask,
  signal: AbortSignal,
  progress: (done: number, total: number) => void,
) => Promise<void>;
const STORAGE_KEY = 'reader:downloadQueue:v1';
const key = (task: DownloadTaskInput) =>
  JSON.stringify([task.source, task.comicId, task.chapter.id]);
const comicKey = (source: string, comicId: string) =>
  JSON.stringify([source.trim(), comicId.trim()]);
function valid(value: unknown): value is DownloadTask {
  if (!value || typeof value !== 'object') return false;
  const t = value as DownloadTask,
    c = t.chapter;
  return (
    typeof t.source === 'string' &&
    !!t.source.trim() &&
    typeof t.comicId === 'string' &&
    !!t.comicId.trim() &&
    typeof t.title === 'string' &&
    !!c &&
    typeof c.id === 'string' &&
    !!c.id.trim() &&
    typeof c.name === 'string' &&
    typeof c.order === 'number' &&
    Number.isFinite(c.order) &&
    typeof c.groupTitle === 'string' &&
    !!c.extern &&
    typeof c.extern === 'object' &&
    !Array.isArray(c.extern) &&
    ['queued', 'downloading', 'failed', 'cancelling'].includes(t.state)
  );
}

/** 章节级顺序队列；运行中任务重启后恢复为排队，失败任务等待用户重试。 */
export class DownloadQueue {
  private tasks: DownloadTask[] = [];
  private listeners = new Set<(event: 'progress' | 'change') => void>();
  private active: {
    task: DownloadTask;
    controller: AbortController;
    finished: Promise<void>;
  } | null = null;
  private readonly detachedCleanup = new Set<DownloadTask>();
  private readonly deletingSources = new Set<string>();
  private readonly deletingComics = new Set<string>();
  private restoring = false;
  /** Flutter discards pending tasks on every restore. The archive's tasks must never be scheduled. */
  prepareBackupReset() {
    const snapshot = [...this.tasks];
    const states = snapshot.map(t => t.state);
    const matches = () =>
      snapshot.length === this.tasks.length &&
      snapshot.every((t, i) => this.tasks[i] === t && t.state === states[i]);
    return {
      count: snapshot.length,
      apply: async (
        commit: (change: {
          key: string;
          expected: string | null;
          value: string;
        }) => void|Promise<void>,
      ) => {
        if (
          this.restoring ||
          !matches() ||
          this.detachedCleanup.size ||
          this.deletingSources.size ||
          this.deletingComics.size ||
          snapshot.some(t => t.state === 'cancelling')
        )
          throw Error('Download queue changed or busy');
        const original = this.storage.getString(STORAGE_KEY) ?? null;
        if (
          original !== JSON.stringify(this.tasks) &&
          !(original === null && !snapshot.length)
        )
          throw Error('Download queue changed on disk');
        this.restoring = true;
        try {
          const running = this.active;
          if (running) {
            // Pause the pump first. Wait for in-flight file writes and cancellation cleanup.
            running.task.state = 'queued';
            running.controller.abort();
            let timer: ReturnType<typeof setTimeout> | undefined;
            try {
              await Promise.race([
                running.finished,
                new Promise<never>((_, reject) => {
                  timer = setTimeout(
                    () => reject(Error('Download did not stop in time')),
                    15000,
                  );
                }),
              ]);
            } finally {
              if (timer !== undefined) clearTimeout(timer);
            }
          }
          const expected = this.storage.getString(STORAGE_KEY) ?? null;
          if (
            this.active ||
            snapshot.length !== this.tasks.length ||
            snapshot.some((t, i) => this.tasks[i] !== t) ||
            (expected !== JSON.stringify(this.tasks) &&
              !(expected === null && !snapshot.length))
          )
            throw Error('Download queue changed before commit');
          await commit({ key: STORAGE_KEY, expected, value: '[]' });
          this.tasks = [];
          for (const listener of this.listeners) {
            try {
              listener('change');
            } catch {
              /* Already committed. */
            }
          }
        } finally {
          this.restoring = false;
          if (
            this.tasks.length &&
            this.storage.getString(STORAGE_KEY) === JSON.stringify(this.tasks)
          )
            this.pump();
        }
      },
    };
  }
  private started = false;
  constructor(
    private storage: Storage,
    private worker: Worker,
    private cleanup?: (task: DownloadTask) => Promise<void>,
  ) {
    try {
      const data: unknown = JSON.parse(storage.getString(STORAGE_KEY) ?? '[]');
      if (Array.isArray(data)) {
        const seen = new Set<string>();
        for (const item of data) {
          if (!valid(item) || seen.has(key(item))) continue;
          seen.add(key(item));
          this.tasks.push({
            ...item,
            state: item.state === 'downloading' ? 'queued' : item.state,
            done: Number.isFinite(item.done) ? item.done : 0,
            total: Number.isFinite(item.total) ? item.total : 0,
            error: typeof item.error === 'string' ? item.error : '',
          });
        }
      }
    } catch {
      /* 无效队列不影响本地已下载内容。 */
    }
  }
  private readonly snapshots = new WeakMap<DownloadTaskInput, DownloadTask>();
  list(): DownloadTask[] {
    return this.tasks.map(task => {
      const snapshot = {
        ...task,
        chapter: { ...task.chapter, extern: { ...task.chapter.extern } },
      };
      this.snapshots.set(snapshot, task);
      return snapshot;
    });
  }
  subscribe(listener: (event: 'progress' | 'change') => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  private publish(event: 'progress' | 'change' = 'change') {
    this.storage.set(STORAGE_KEY, JSON.stringify(this.tasks));
    for (const listener of this.listeners) listener(event);
  }
  start() {
    if (this.started || this.restoring) return;
    this.started = true;
    this.publish();
    this.pump();
  }
  enqueue(inputs: readonly DownloadTaskInput[]): number {
    if (this.restoring) return 0;
    const existing = new Set(this.tasks.map(key));
    let count = 0;
    for (const input of inputs) {
      const id = key(input);
      if (
        existing.has(id) ||
        this.deletingSources.has(input.source) ||
        this.deletingComics.has(comicKey(input.source, input.comicId))
      )
        continue;
      const task: DownloadTask = {
        ...input,
        chapter: { ...input.chapter, extern: { ...input.chapter.extern } },
        state: 'queued',
        done: 0,
        total: 0,
        error: '',
      };
      if (!valid(task)) continue;
      existing.add(id);
      this.tasks.push(task);
      count++;
    }
    if (count) {
      this.publish();
      this.pump();
    }
    return count;
  }
  cancel(input: DownloadTaskInput): boolean {
    return this.cancelBatch([input]) > 0;
  }
  /** 一次持久化完整取消意图，再中断当前请求。队列不会在循环中抢先启动下一章。
   * 若确认期间原任务完成并重新入队，旧页面快照不能取消后来创建的同名任务。 */
  cancelBatch(inputs: readonly DownloadTaskInput[]): number {
    if (this.restoring) return 0;
    const requested = new Map(inputs.map(item => [key(item), item]));
    const targets = this.tasks.filter(task => {
      const input = requested.get(key(task));
      if (!input || task.state === 'cancelling') return false;
      const original = this.snapshots.get(input);
      return !original || original === task;
    });
    if (!targets.length) return 0;
    for (const task of targets) {
      task.state = 'cancelling';
      task.cancelRequested = true;
      task.error = '';
    }
    this.publish();
    for (const task of targets) {
      if (this.active?.task === task) this.active.controller.abort();
      else this.cleanupWaitingTask(task);
    }
    this.pump();
    return targets.length;
  }
  retry(input: DownloadTaskInput): boolean {
    if (this.restoring) return false;
    const task = this.tasks.find(item => key(item) === key(input));
    if (
      !task ||
      task.state !== 'failed' ||
      this.deletingSources.has(input.source) ||
      this.deletingComics.has(comicKey(input.source, input.comicId))
    )
      return false;
    task.state = task.cancelRequested ? 'cancelling' : 'queued';
    task.error = '';
    task.done = 0;
    task.total = 0;
    this.publish();
    if (task.cancelRequested) this.cleanupWaitingTask(task);
    this.pump();
    return true;
  }
  /** 删除期间拒绝同漫画的新任务，并等待所有取消任务完成文件清理。 */
  async withSourceDeletion<T>(
    source: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    if (this.restoring) throw Error('正在恢复备份');
    if (this.deletingSources.has(source)) throw Error('该插件的下载正在删除');
    this.deletingSources.add(source);
    try {
      const matches = () => this.tasks.filter(task => task.source === source);
      const comics = new Set(matches().map(task => task.comicId));
      if (comics.size) {
        this.cancelBatch(matches());
        for (const id of comics)
          await this.withComicDeletion(source, id, cancel => cancel());
      }
      return await operation();
    } finally {
      this.deletingSources.delete(source);
    }
  }
  async withComicDeletion<T>(
    source: string,
    comicId: string,
    operation: (cancelRemaining: () => Promise<void>) => Promise<T>,
  ): Promise<T> {
    if (this.restoring) throw Error('正在恢复备份');
    const id = comicKey(source, comicId);
    if (this.deletingComics.has(id)) throw new Error('该漫画的下载正在删除');
    this.deletingComics.add(id);
    try {
      return await operation(async () => {
        const matches = () =>
          this.tasks.filter(task => comicKey(task.source, task.comicId) === id);
        this.cancelBatch(matches());
        this.start();
        await new Promise<void>((resolve, reject) => {
          const check = () => {
            const pending = matches(),
              failure = pending.find(
                task => task.state === 'failed' && task.cancelRequested,
              );
            if (failure) {
              unsubscribe();
              reject(new Error(failure.error || '取消下载任务失败'));
            } else if (!pending.length) {
              unsubscribe();
              resolve();
            }
          };
          const unsubscribe = this.subscribe(check);
          check();
        });
      });
    } finally {
      this.deletingComics.delete(id);
    }
  }
  /** 排队章节无需等待正在下载的章节结束；清理实现负责同步文件操作。 */
  private cleanupWaitingTask(task: DownloadTask) {
    if (
      !this.started ||
      this.active?.task === task ||
      this.detachedCleanup.has(task)
    )
      return;
    this.detachedCleanup.add(task);
    void Promise.resolve()
      .then(() => this.cleanup?.({ ...task }))
      .then(
        () => {
          const index = this.tasks.indexOf(task);
          if (index >= 0) this.tasks.splice(index, 1);
        },
        error => {
          if (this.tasks.includes(task)) {
            task.state = 'failed';
            task.error = downloadErrorMessage(error);
          }
        },
      )
      .finally(() => {
        this.detachedCleanup.delete(task);
        this.publish();
        this.pump();
      });
  }
  private pump() {
    if (!this.started || this.active || this.restoring) return;
    const task =
      this.tasks.find(
        item => item.state === 'cancelling' && !this.detachedCleanup.has(item),
      ) ?? this.tasks.find(item => item.state === 'queued');
    if (!task) return;
    const controller = new AbortController(),
      cleaning = task.state === 'cancelling';
    let finish!: () => void;
    const finished = new Promise<void>(resolve => {
      finish = resolve;
    });
    this.active = { task, controller, finished };
    if (!cleaning) task.state = 'downloading';
    this.publish();
    void Promise.resolve()
      .then(() =>
        cleaning
          ? (this.cleanup?.({ ...task }) ?? Promise.resolve())
          : this.worker({ ...task }, controller.signal, (done, total) => {
              if (
                this.active?.task !== task ||
                controller.signal.aborted ||
                !this.tasks.includes(task)
              )
                return;
              task.done = done;
              task.total = total;
              this.publish('progress');
            }),
      )
      .then(
        () => {
          if (cleaning || !controller.signal.aborted) {
            const index = this.tasks.indexOf(task);
            if (index >= 0) this.tasks.splice(index, 1);
          }
        },
        error => {
          if (
            (cleaning || !controller.signal.aborted) &&
            this.tasks.includes(task)
          ) {
            task.state = 'failed';
            task.error = downloadErrorMessage(error);
          }
        },
      )
      .finally(() => {
        if (this.active?.task === task) this.active = null;
        try {
          this.publish();
          this.pump();
        } finally {
          finish();
        }
      });
  }
}
