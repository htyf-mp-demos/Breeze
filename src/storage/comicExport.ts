import type { Buffer } from 'buffer';
import {
  offlineChapterIsJm,
  type OfflineComic,
} from '../reader/offlineLibrary';
import { encodeChapter } from './offlineBackup';
import { backupAssetPaths } from './backupAssetPaths';
import { writeDownloadZip } from './downloadZip';
import { encodeReaderZip } from './readerZip';

type FileReader = {
  size: number;
  read: (offset: number, length: number) => Promise<Buffer>;
};
type Open = (
  name: string,
  aliases: ReadonlyMap<string, readonly string[]>,
) => Promise<FileReader>;
export function exportName(input: string, fallback = 'comic') {
  const safe =
    Array.from(
      input.replace(/[<>:"/\\|?*\x00-\x1f\s]+/g, '_').replace(/^[._]+/, ''),
    )
      .slice(0, 55)
      .join('')
      .replace(/[._]+$/, '') || fallback;
  return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(safe) ? '_' + safe : safe;
}
async function extension(file: FileReader) {
  const bytes = await file.read(0, Math.min(file.size, 16));
  const hex = bytes.toString('hex');
  if (hex.startsWith('89504e47')) return '.png';
  if (hex.startsWith('47494638')) return '.gif';
  if (hex.startsWith('424d')) return '.bmp';
  if (bytes.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  if (bytes.toString('ascii', 4, 12) === 'ftypavif') return '.avif';
  return '.jpg';
}
export async function writeComicZip(
  comic: OfflineComic,
  open: Open,
  append: (bytes: Buffer) => Promise<void>,
) {
  const { source, comicId, title, comicMetadata: m } = comic;
  if (!comic.chapters.length) throw Error('Missing chapters');
  const assets = new Map<string, FileReader>();
  const original = comic.chapters.map(encodeChapter);
  const cover = m?.cover ?? {};
  const coverPath = String(
    (cover.extern as { path?: string })?.path || cover.path || comicId + '.jpg',
  );
  async function add(
    prefix: string,
    path: string,
    chapterId = '',
    storageChapterId = '',
    jmDecoded = false,
  ) {
    const { name, legacy } = backupAssetPaths({
      from: source,
      comicId,
      chapterId,
      storageChapterId,
      path,
      isCover: prefix === 'cover',
      jmDecoded,
    });
    const file = await open(name, new Map([[name, legacy]]));
    const filename = prefix + (await extension(file));
    if (assets.has(filename)) throw Error('Duplicate image');
    assets.set(filename, file);
    return filename;
  }
  try {
    await add('cover', coverPath);
  } catch (error) {
    if (!(error instanceof Error && error.message === 'Missing download image'))
      throw error;
  }
  const processed = [];
  for (const [i, chapter] of original.entries()) {
    const name =
      (original.length > 1 ? String(i + 1) + '.' : '') +
      exportName(chapter.name || chapter.storageChapterId, 'chapter');
    const pages = chapter.images.filter(
      image => image.extern?.downloadSkipped !== true,
    );
    // Flutter pairs original and processed images by index, including after a skipped page.
    chapter.images = pages;
    if (!pages.length && chapter.extern?.breezeEmpty !== true)
      throw Error('Empty chapter');
    const images = [];
    for (const [j, page] of pages.entries()) {
      const number = String(j + 1).padStart(String(pages.length).length, '0');
      const path = await add(
        name + '/' + number,
        page.path,
        chapter.epId,
        page.storageChapterId,
        offlineChapterIsJm(comic.chapters[i], source),
      );
      const file = path.slice(name.length + 1);
      images.push({ ...page, name: file, path: file });
    }
    processed.push({ ...chapter, name, images });
  }
  if (!processed.some(item => item.images.length)) throw Error('Missing pages');
  const comicInfo = {
    description: '',
    creator: {},
    titleMeta: [],
    metadata: [],
    ...m,
    cover,
    id: comicId,
    title,
  };
  const detail = (chapters: typeof original) => ({
    comicInfo,
    eps: chapters.map(({ images, ...ep }) => ({
      ...ep,
      requestId: ep.taskChapterId,
    })),
    extern: { source, version: 'v2', downloadChapters: chapters },
  });
  await writeDownloadZip(
    encodeReaderZip(detail(original), detail(processed), 'comic'),
    new Set(assets.keys()),
    async name => assets.get(name)!,
    append,
    undefined,
    'comic',
  );
}
export async function exportComics(
  items: OfflineComic[],
  save: (comic: OfflineComic) => Promise<boolean>,
) {
  let saved = 0,
    failed = 0;
  for (const item of items) {
    try {
      if (!(await save(item))) return { saved, failed, cancelled: true };
      saved++;
    } catch {
      failed++;
    }
  }
  return { saved, failed, cancelled: false };
}
