import type { LocalChapter, LocalPhoto } from './comicPageEdit';
function natural(a: string, b: string) {
  const split = (name: string) => name.toLowerCase().match(/\d+|\D+/g) ?? [];
  const left = split(a),
    right = split(b);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const x = left[i],
      y = right[i];
    if (x === y) continue;
    if (/^\d+$/.test(x) && /^\d+$/.test(y)) {
      const p = x.replace(/^0+/, ''),
        q = y.replace(/^0+/, '');
      if (p.length !== q.length) return p.length - q.length;
      if (p !== q) return p < q ? -1 : 1;
    } else return x < y ? -1 : 1;
  }
  return left.length - right.length || (a === b ? 0 : a < b ? -1 : 1);
}

import type { ComicImportStageFiles } from './comicImportStage';
type Node = {
  name: string;
  children: Map<string, Node>;
  images: LocalPhoto[];
  archives: LocalPhoto[];
};
function folder(name: string): Node {
  return { name, children: new Map(), images: [], archives: [] };
}
const byName = (a: { name: string }, b: { name: string }) =>
  natural(a.name, b.name);
function parse(directory: string, entries: string[]) {
  const tree = folder(''),
    archives: LocalPhoto[] = [],
    covers: LocalPhoto[] = [];
  for (const entry of entries) {
    const parts = entry.split('/');
    if (
      parts.length > 128 ||
      parts.some(
        part => !part || part === '.' || part === '..' || /[\\\0]/.test(part),
      )
    )
      throw Error('Invalid archive path');
    if (parts.some(part => part.startsWith('.') || part === '__MACOSX'))
      continue;
    const name = parts.pop()!;
    let current = tree;
    for (const part of parts) {
      if (!current.children.has(part)) current.children.set(part, folder(part));
      current = current.children.get(part)!;
    }
    const file = { name, path: directory + '/' + entry };
    if (/\.(zip|cbz|tar|cbt)$/i.test(name)) {
      current.archives.push(file);
      archives.push(file);
      continue;
    }
    if (/\.(cb7|cbr|7z|rar)$/i.test(name)) throw Error('Unsupported archive');
    if (!/\.(jpe?g|png|gif|webp|bmp|heic|heif|avif)$/i.test(name)) continue;
    current.images.push(file);
    if (/^cover\.[^.]+$/i.test(name)) covers.push(file);
  }
  return { tree, archives, covers };
}
type Parsed = ReturnType<typeof parse>;
function collect(
  root: Parsed,
  title: string,
  uncategorized: string,
  nested: Map<string, Parsed>,
) {
  const cover = root.covers.sort(
    (a, b) =>
      a.path.split('/').length - b.path.split('/').length ||
      natural(a.path, b.path),
  )[0];
  const output: LocalChapter[] = [],
    loose: LocalPhoto[] = [];
  const group = (a: string, b: string) => (a ? a + '/' + b : b);
  function walk(node: Node, volume: string, archiveName?: string) {
    const images = node.images.filter(photo => photo !== cover).sort(byName);
    const children = [...node.children.values()].sort(byName);
    if (!children.length && !node.archives.length) {
      if (images.length)
        output.push({
          name: archiveName || node.name || title,
          volume,
          photos: images,
        });
      return;
    }
    if (
      archiveName &&
      !images.length &&
      !node.archives.length &&
      children.length === 1 &&
      !children[0].children.size &&
      !children[0].archives.length
    ) {
      walk(children[0], volume, archiveName);
      return;
    }
    for (const photo of images) loose.push(photo);
    const childGroup = node.name ? group(volume, node.name) : volume;
    for (const archive of node.archives.sort(byName)) {
      const extracted = nested.get(archive.path);
      if (!extracted) throw Error('Nested archive');
      walk(
        extracted.tree,
        archiveName ? group(volume, archiveName) : childGroup,
        archive.name.replace(/\.[^.]+$/, ''),
      );
    }
    for (const child of children) walk(child, childGroup);
  }
  walk(root.tree, '');
  if (loose.length)
    output.push({
      name: uncategorized,
      volume: '',
      photos: loose.sort(byName),
    });
  if (!output.length) throw Error('No comic images');
  if (output.length === 1) {
    output[0].name = title;
    output[0].volume = '';
  }
  return { chapters: output, cover: cover ?? output[0].photos[0] };
}
export function scanChapterArchive(
  directory: string,
  entries: string[],
  title: string,
  uncategorized: string,
) {
  return collect(parse(directory, entries), title, uncategorized, new Map())
    .chapters;
}
// Every extraction owns an independently registered cache directory. Keep it alive until copies commit.
export async function withChapterArchive<T>(
  fs: ComicImportStageFiles,
  path: string,
  title: string,
  uncategorized: string,
  save: (
    chapters: LocalChapter[],
    cover: LocalPhoto,
    directories: readonly string[],
  ) => Promise<T>,
) {
  const staged: string[] = [],
    nested = new Map<string, Parsed>();
  let count = 0;
  async function expand(file: string, depth: number): Promise<Parsed> {
    if (depth > 8 || staged.length >= 512) throw Error('Archive limit');
    const directory = await fs.createTempDirectory();
    staged.push(directory);
    await fs.extract(file, directory);
    const entries = await fs.listFiles(directory);
    count += entries.length;
    if (count > 65532) throw Error('Archive limit');
    const result = parse(directory, entries);
    for (const child of result.archives)
      nested.set(child.path, await expand(child.path, depth + 1));
    return result;
  }
  try {
    const scan = collect(await expand(path, 0), title, uncategorized, nested);
    return await save(scan.chapters, scan.cover, staged.slice());
  } finally {
    for (const directory of staged.reverse())
      await fs.removeTempDirectory(directory).catch(() => {});
  }
}
