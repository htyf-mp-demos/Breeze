import { htyfDownloadAssetCandidates } from '../reader/htyfAssetPaths';

type Input = Omit<Parameters<typeof htyfDownloadAssetCandidates>[0], 'root'>;
const canonical = /^downloads\/(?:jm-decoder-v2\/)?f_\d+\/f_\d+\/f_\d+\/f_\d+$/;
const segment = (s: string) =>
  !!s && s !== '.' && s !== '..' && !/[\\/\u0000-\u001f]/.test(s);
export function validLegacyAsset(name: string) {
  const parts = name.split('/');
  if (parts.shift() !== 'downloads') return false;
  if (parts[0] === 'jm-decoder-v2' && parts[1] !== 'original') parts.shift();
  return (
    (parts.length === 4 || parts.length === 5) &&
    parts[1] === 'original' &&
    parts.every(segment) &&
    /^[a-zA-Z0-9_.-]+$/.test(parts[parts.length - 1])
  );
}
// Match the reader's lookup order, including the hash of the unmodified path.
// Reject unsafe identity segments before path normalization can collapse them.
export function backupAssetPaths(input: Input) {
  const [first, ...rest] = htyfDownloadAssetCandidates({
    ...input,
    root: '/downloads',
  });
  const name = first?.path.slice(1);
  if (!name || !canonical.test(name))
    throw Error('Missing canonical image path');
  const legacy: string[] = [];
  if (!segment(input.from.trim())) return { name, legacy };
  const comic = input.comicId.trim();
  const chapters = [input.storageChapterId?.trim(), input.chapterId.trim()];
  for (const item of rest) {
    const candidate = item.path.slice(1);
    if (!validLegacyAsset(candidate)) continue;
    const tail = candidate
      .slice(
        name.startsWith('downloads/jm-decoder-v2/')
          ? 'downloads/jm-decoder-v2/'.length
          : 'downloads/'.length,
      )
      .split('/');
    if (
      tail[0] !== input.from.trim() ||
      tail.length !== (input.isCover ? 4 : 5)
    )
      continue;
    const encoded =
      /^f_\d+$/.test(tail[2]) && (input.isCover || /^f_\d+$/.test(tail[3]));
    const raw =
      segment(comic) &&
      tail[2] === comic &&
      (input.isCover || chapters.includes(tail[3]));
    if (encoded || raw) legacy.push(candidate);
  }
  return { name, legacy };
}
export async function locateBackupFile(
  name: string,
  aliases: ReadonlyMap<string, readonly string[]>,
  usable: (path: string) => Promise<boolean>,
) {
  if (!canonical.test(name)) throw Error('Invalid image destination');
  if (await usable(name)) return name;
  for (const path of aliases.get(name) ?? [])
    if (validLegacyAsset(path) && (await usable(path))) return path;
  throw Error('Missing download image');
}
