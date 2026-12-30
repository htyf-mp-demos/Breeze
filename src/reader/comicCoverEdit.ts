import type { OfflineComic } from './offlineLibrary';
import type { ComicEdit } from './comicEdit';
import { htyfDownloadAssetCandidates } from './htyfAssetPaths';
type Files = {
  exists: (path: string) => Promise<boolean>;
  mkdir: (path: string) => Promise<void>;
  copy: (from: string, to: string) => Promise<void>;
  move: (from: string, to: string) => Promise<void>;
  remove: (path: string) => Promise<void>;
  header: (path: string) => Promise<string>;
  size: (path: string) => Promise<number>;
};
function extension(header: string) {
  if (header.startsWith('ffd8ff')) return '.jpg';
  if (header.startsWith('89504e470d0a1a0a')) return '.png';
  if (header.startsWith('47494638')) return '.gif';
  if (header.startsWith('424d')) return '.bmp';
  if (header.startsWith('52494646') && header.slice(16, 24) === '57454250')
    return '.webp';
  if (header.slice(8, 24) === '6674797061766966') return '.avif';
  throw Error('Unsupported image');
}
export async function replaceComicCover(
  record: OfflineComic,
  sourcePath: string,
  root: string,
  id: string,
  files: Files,
  commit: (change: ComicEdit) => OfflineComic,
) {
  const size = await files.size(sourcePath);
  if (!Number.isSafeInteger(size) || size < 12 || !/^[a-f0-9-]{36}$/i.test(id))
    throw Error('Invalid image');
  const name = 'cover_' + id + extension(await files.header(sourcePath));
  const pathFor = (path: string) =>
    htyfDownloadAssetCandidates({
      root,
      from: record.source,
      comicId: record.comicId,
      path,
      chapterId: '',
      isCover: true,
    })[0].path;
  const target = pathFor(name),
    tmp = target + '.part-' + id;
  const old = record.comicMetadata?.cover;
  const oldPath = typeof old?.path === 'string' ? old.path : '';
  const previous =
    typeof old?.extern === 'object' && old.extern !== null ? old.extern : {};
  const cover = {
    name,
    path: name,
    url: '',
    id: 'local_cover_' + id,
    extern: { ...previous, path: name, local: true },
  };
  if ((await files.exists(target)) || (await files.exists(tmp)))
    throw Error('Cover exists');
  await files.mkdir(target.slice(0, target.lastIndexOf('/')));
  let moved = false,
    result: OfflineComic;
  try {
    await files.copy(sourcePath, tmp);
    if ((await files.size(tmp)) !== size) throw Error('Incomplete file');
    await files.move(tmp, target);
    moved = true;
    result = commit({ kind: 'cover', cover });
  } catch (error) {
    await files.remove(moved ? target : tmp).catch(() => {});
    throw error;
  }
  // Only retire a generated cover from this record after its replacement is durable.
  if (
    /^cover_[a-f0-9-]{36}\.(png|jpg|gif|webp|bmp|avif)$/i.test(oldPath) &&
    oldPath !== name &&
    old?.id === 'local_cover_' + oldPath.slice(6, 42)
  ) {
    const oldFile = pathFor(oldPath);
    if (oldFile !== target && oldFile !== sourcePath)
      await files.remove(oldFile).catch(() => {});
  }
  return result;
}
