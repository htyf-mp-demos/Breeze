/** 与源 encode_path 对齐的函数：返回 `f_` 加 XXH3-128 无符号十进制。 */
export type EncodeAssetPath = (value: string) => string;
export interface AssetPathsInput {
  root: string; from: string; path: string; comicId: string; chapterId: string; storageChapterId?: string; isCover: boolean; jmDecoded?: boolean;
  encode: EncodeAssetPath;
}
export interface AssetCandidate {path: string; location: 'canonicalDownload' | 'legacyDownload'}

/** Android/iOS 使用 POSIX 路径；相对路径分隔符按源端规则替换成下划线。 */
export function normalizeStoredAssetPath(raw: string): string {
  const text = raw.trim();
  if (!text) throw new Error('normalizeStoredAssetPath requires non-empty path');
  const candidate = text.startsWith('/') ? (text.replace(/\/+$/, '').split('/').at(-1) || '/') : text;
  const safe = candidate.replace(/[^a-zA-Z0-9_.-]/g, '_');
  if (!safe) throw new Error('normalizeStoredAssetPath received invalid path');
  return safe;
}

function normalizeAbsolute(raw: string): string {
  if (!raw.startsWith('/')) throw new Error('资产根目录必须是绝对路径');
  const parts: string[] = [];
  for (const part of raw.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') parts.pop(); else parts.push(part);
  }
  return `/${parts.join('/')}`;
}
function join(...segments: string[]): string {
  let result = '';
  for (const segment of segments) {
    if (!segment) continue;
    result = segment.startsWith('/') ? segment : `${result}/${segment}`;
  }
  return normalizeAbsolute(result);
}
function within(root: string, path: string): boolean { return path === root || path.startsWith(root === '/' ? '/' : `${root}/`); }
function extension(name: string): string {
  const index = name.lastIndexOf('.');
  return index <= 0 ? '' : name.slice(index);
}

/** 生成源端下载文件的规范路径及可安全使用的历史候选，保持查询顺序。 */
export function downloadAssetCandidates(input: AssetPathsInput): AssetCandidate[] {
  const root = normalizeAbsolute(input.root);
  const source = input.from.trim(), path = input.path.trim(), comic = input.comicId.trim(), chapter = input.chapterId.trim();
  const effectiveChapter = input.storageChapterId?.trim() || chapter;
  if (!path) return [];
  const normalized = normalizeStoredAssetPath(path);
  const encode = (value: string) => {
    const result = input.encode(value);
    if (!/^f_\d+$/.test(result)) throw new Error('资源路径哈希格式无效');
    return result;
  };
  const candidate = join(root, encode(source), encode(comic), encode(effectiveChapter), encode(normalized));
  if (!within(root, candidate)) throw new Error('生成的资产路径越出根目录');
  const result: AssetCandidate[] = [{path: candidate, location: 'canonicalDownload'}];
  const append = (comicSegment: string, chapterSegment: string, fileName: string) => {
    const item = join(root, source, 'original', comicSegment, input.isCover ? '' : chapterSegment, normalizeStoredAssetPath(fileName));
    if (within(root, item) && !result.some(entry => entry.path === item)) result.push({path: item, location: 'legacyDownload'});
  };
  const chapters = new Set([effectiveChapter]);
  if (chapter) chapters.add(chapter);
  for (const key of chapters) {
    append(encode(comic), encode(key), encode(normalized));
    const ext = extension(normalized);
    if (ext) append(encode(comic), encode(key), `${encode(path)}${ext}`);
    append(comic, key, normalized);
  }
  return result;
}
