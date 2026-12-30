import type { ComicImportPlan } from './comicImportPlan';
import type { LocalChapter, LocalPhoto } from './comicPageEdit';
import { localComicSource } from './localComicEntry';
import { normalizeStoredAssetPath } from './assetPaths';

function uniqueName(name: string, used: Set<string>) {
  const dot = name.lastIndexOf('.'),
    stem = dot > 0 ? name.slice(0, dot) : name,
    ext = dot > 0 ? name.slice(dot) : '';
  let next = name;
  for (let n = 2; used.has(normalizeStoredAssetPath(next)); n++)
    next = stem + '_' + n + ext;
  used.add(normalizeStoredAssetPath(next));
  return next;
}
// The import transaction takes one root. Every input must belong to this scan, including nested archives.
export function planLocalArchive(input: {
  title: string;
  chapters: LocalChapter[];
  cover: LocalPhoto;
  directories: readonly string[];
  uuid: () => string;
  now: Date;
}): { directory: string; plan: ComicImportPlan } {
  const { chapters, uuid, cover } = input;
  const title = input.title.trim(),
    first = input.directories[0];
  if (
    !title ||
    !chapters.length ||
    !first ||
    !Number.isFinite(input.now.getTime())
  )
    throw Error('Missing local comic');
  const directory = first.slice(0, first.lastIndexOf('/'));
  if (
    !directory.startsWith('/') ||
    !input.directories.every(
      dir =>
        dir.startsWith(directory + '/') &&
        !dir.slice(directory.length + 1).includes('/'),
    )
  )
    throw Error('Invalid staging area');
  const relative = (photo: LocalPhoto) => {
    if (
      !input.directories.some(dir => photo.path.startsWith(dir + '/')) ||
      !photo.path.endsWith('/' + photo.name) ||
      photo.path.includes('\\') ||
      photo.path.includes('\0') ||
      photo.path
        .slice(1)
        .split('/')
        .some(part => !part || part === '.' || part === '..')
    )
      throw Error('Invalid staged image');
    return photo.path.slice(directory.length + 1);
  };
  const stamp = String(input.now.getTime()) + '000',
    coverName =
      'cover_' + stamp + cover.name.slice(cover.name.lastIndexOf('.'));
  const comicId = 'local_' + uuid();
  const plan: ComicImportPlan = {
    source: localComicSource,
    comicId,
    title,
    metadata: {
      description: '',
      creator: { id: '', name: '', avatar: { id: '', name: '', url: '' } },
      metadata: [],
      titleMeta: [],
      cover: {
        id: 'local_cover_' + stamp,
        url: '',
        name: coverName,
        path: coverName,
        extern: { path: coverName, local: true },
      },
    },
    cover: { archivePath: relative(cover), originalPath: coverName },
    chapters: chapters.map(({ name, volume, photos }, index) => {
      if (!name.trim() || !photos.length) throw Error('Empty chapter');
      const id = 'local:' + uuid(),
        used = new Set<string>();
      const images = photos.map(photo => ({
        archivePath: relative(photo),
        originalPath: uniqueName(photo.name, used),
        storageChapterId: id,
      }));
      const docs = images.map((image, i) => ({
        id: 'local:' + uuid(),
        originalName: photos[i].name,
        path: image.originalPath,
        storageChapterId: id,
        fileServer: '',
        extern: { local: true },
      }));
      return {
        chapter: {
          id,
          storageId: id,
          requestId: '',
          name,
          groupTitle: volume,
          order: index + 1,
          extern: { local: true },
        },
        snapshot: {
          epId: id,
          epName: name,
          length: docs.length,
          epPages: String(docs.length),
          docs,
        },
        images,
      };
    }),
  };
  return { plan, directory };
}
