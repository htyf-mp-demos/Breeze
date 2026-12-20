/** 已按源 DownloadChapterAdapter 规范化的章节标识。 */
export interface ChapterRef {
  id: string;
  order: number;
  requestId?: string | null;
  storageId?: string | null;
  extern: Record<string, unknown>;
}

/** 阅读页图片数据；storageChapterId 供离线资源定位。 */
export interface ReadPage {
  id: string;
  originalName: string;
  path: string;
  fileServer: string;
  storageChapterId: string;
  /** 仅离线快照使用：保存该章节下载时的图片处理类型。 */
  offlineJmDecoded?: boolean;
  extern: Record<string, unknown>;
}

export interface ReadSnapshot {
  epId: string;
  epName: string;
  epPages: string;
  length: number;
  docs: ReadPage[];
}

/** 输入列表必须已由与源端一致的章节适配器规范化；hashChapterId 对应源 MD5(UTF-8(trim(id)))。 */
export interface ReadSnapshotRequest {
  comicId: string;
  order: number;
  chapters: readonly ChapterRef[];
  selectedChapterId?: string | null;
  requestId: string;
  logicalKey: string;
  storageChapterId: string;
  chapterExtern: Record<string, unknown>;
  hashChapterId: (id: string) => string;
}

/** PluginRuntime.call 的最小接口，调用失败会直接向上抛出。 */
export interface ReadPlugin {
  call(path: string, args: unknown[]): Promise<unknown>;
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function string(value: unknown): string { return value == null ? '' : String(value); }
function requestId(chapter: ChapterRef): string { return chapter.requestId?.trim() || chapter.id; }

/** 按源端顺序尝试请求章节、漫画 ID 和空章节 ID，返回规范化的阅读数据。 */
export async function fetchReadSnapshot(plugin: ReadPlugin, input: ReadSnapshotRequest): Promise<ReadSnapshot> {
  let chapter: ChapterRef | undefined;
  if (!input.requestId.trim() && !input.logicalKey.trim()) {
    const selected = input.selectedChapterId?.trim() || '';
    chapter = selected ? input.chapters.find(c => c.id === selected || requestId(c) === selected || String(c.order) === selected) : undefined;
    chapter ??= input.chapters.find(c => c.order === input.order) ?? input.chapters[0];
  }
  const resolved = input.requestId.trim() || (chapter ? requestId(chapter) : '') || String(input.order);
  const extern = {...input.chapterExtern, ...chapter?.extern, order: input.order};
  const candidates = [resolved, ...(input.comicId !== resolved ? [input.comicId] : []), ''];
  let snapshot: Record<string, unknown> = {};
  let sourceChapter: Record<string, unknown> = {};
  let pages: unknown[] = [];
  for (const candidate of candidates) {
    const payload: Record<string, unknown> = {comicId: input.comicId, extern};
    if (candidate.trim()) payload.chapterId = candidate;
    const result = await plugin.call('getReadSnapshot', [payload]);
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new TypeError('插件返回格式错误');
    const root = object(result);
    const data = object(root.data);
    snapshot = Object.keys(data).length ? data : root;
    sourceChapter = object(snapshot.chapter);
    const primary = Array.isArray(sourceChapter.pages) ? sourceChapter.pages : [];
    pages = primary.length ? primary : Array.isArray(sourceChapter.docs) ? sourceChapter.docs : [];
    if (pages.length) break;
  }
  const fallback = string(sourceChapter.id ?? sourceChapter.epId) || resolved;
  const logical = input.logicalKey.trim() || chapter?.id || input.selectedChapterId?.trim() || fallback.trim() || String(input.order);
  const storage = input.storageChapterId.trim() || (chapter ? chapter.storageId?.trim() || input.hashChapterId(chapter.id.trim()) : '');
  const comic = object(snapshot.comic);
  const chapterName = string(sourceChapter.name ?? sourceChapter.epName);
  const docs = pages.map(item => {
    const page = object(item);
    return {id: string(page.id) || logical, originalName: string(page.name ?? page.originalName), path: string(page.path), fileServer: string(page.url ?? page.fileServer), storageChapterId: storage, extern: object(page.extern)};
  });
  return {epId: logical, epName: chapterName.trim() ? chapterName : string(comic.title), epPages: String(docs.length), length: docs.length, docs};
}
