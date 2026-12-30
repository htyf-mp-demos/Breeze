import jssdk from '@htyf-mp/js-sdk';
import * as RNFS from '@dr.pogodin/react-native-fs';
import { Buffer } from 'buffer';
import { breezeStorage } from './storage';
import { DownloadSwap, swapKey } from './downloadSwap';
import { openDownloadZip, writeDownloadZip } from './downloadZip';
import { locateBackupFile } from './backupAssetPaths';
import { stageDownloads, captureDownloads } from './offlineBackup';
import { decodeReaderZip } from './readerZip';
import { offlineIdle } from '../reader/htyfOfflineLibrary';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';

const root = () =>
  jssdk.getDocumentDir().replace(/\/+$/, '') + '/breeze/download';
function append(path: string, data: Buffer) {
  return RNFS.appendFile(path, Uint8Array.from(data).buffer);
}
async function reader(path: string) {
  const stat = await RNFS.stat(path);
  if (!stat.isFile()) throw Error('Missing backup file');
  return {
    size: stat.size,
    read: async (offset: number, length: number) =>
      Buffer.from(await RNFS.read(path, length, offset, 'ArrayBuffer')),
  };
}
function swap() {
  return new DownloadSwap(
    breezeStorage,
    {
      exists: path => RNFS.exists(path),
      move: (from, to) => RNFS.moveFile(from, to),
      remove: path => RNFS.unlink(path),
      mkdir: path => RNFS.mkdir(path),
      append,
    },
    root(),
  );
}
export function hasDownloadRecovery() {
  return !!breezeStorage.getString(swapKey);
}
let recovering: Promise<void> | undefined;
export function recoverDownloadBackup() {
  return (recovering ??= swap()
    .recover()
    .finally(() => {
      recovering = undefined;
    }));
}
function idle() {
  return (
    offlineIdle() &&
    !breezeStorage
      .getAllKeys()
      .some(
        k =>
          (k.startsWith('reader:comic-import:v1:') ||
            k.startsWith('reader:download-delete-cleanup:v1:')) &&
          breezeStorage.getString(k),
      )
  );
}
export function downloadRestoreFiles() {
  return { id: quickCryptoBackend.randomUUID(), swap: swap(), idle };
}
export async function readBackupFile(path: string) {
  return openDownloadZip(await reader(path));
}
export async function downloadFilePath(
  name: string,
  aliases: ReadonlyMap<string, readonly string[]>,
) {
  const base = root();
  const absolute = (entry: string) => base + entry.slice('downloads'.length);
  const selected = await locateBackupFile(name, aliases, async entry => {
    const file = absolute(entry);
    if (!(await RNFS.exists(file))) return false;
    const stat = await RNFS.stat(file);
    return stat.isFile() && stat.size > 0;
  });
  return absolute(selected);
}
export async function openDownloadFile(
  name: string,
  aliases: ReadonlyMap<string, readonly string[]>,
) {
  return reader(await downloadFilePath(name, aliases));
}
export async function writeBackupFile(
  path: string,
  metadata: Buffer,
  progress?: (done: number, total: number) => void,
) {
  if (hasDownloadRecovery() || !idle()) throw Error('Download files are busy');
  const before = captureDownloads(breezeStorage);
  const data = decodeReaderZip(metadata).data as {
    unifiedComicDownload: unknown;
  };
  const { assets, aliases } = stageDownloads(data.unifiedComicDownload);

  await RNFS.writeFile(path, '', 'utf8');
  await writeDownloadZip(
    metadata,
    assets,
    name => openDownloadFile(name, aliases),
    bytes => append(path, bytes),
    progress,
  );
  const after = captureDownloads(breezeStorage);
  if (
    hasDownloadRecovery() ||
    !idle() ||
    after.size !== before.size ||
    [...before].some(([k, v]) => after.get(k) !== v)
  )
    throw Error('Downloads changed during export');
}
