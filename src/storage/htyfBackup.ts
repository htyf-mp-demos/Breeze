import * as RNFS from '@dr.pogodin/react-native-fs';

import {
  pickDirectory,
  saveDocuments,
  errorCodes,
  isErrorWithCode,
} from '@react-native-documents/picker';
import { htyfDownloadQueue } from '../reader/htyfDownloadQueue';
import { pickHtyfComicZip } from '../reader/htyfComicZipPicker';
import { ComicImportStageCleanup } from '../reader/comicImportStageCleanup';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';
import { breezeStorage } from './storage';
import {
  openDownloadFile,
  readBackupFile,
  writeBackupFile,
  downloadRestoreFiles,
} from './htyfDownloadBackup';
import { exportReaderBackup, prepareReaderRestore } from './readerBackup';

import { inspectHtyfPlugin } from '../plugin/htyfPluginRuntime';
import { withNetworkTimeout } from '../plugin/networkTimeout';
export function inspectBackupSource(bundle: string) {
  return withNetworkTimeout(signal => inspectHtyfPlugin(bundle, signal), 15000);
}
import { exportDirectory } from './exportDirectory';
import { writeComicZip, exportName, exportComics } from './comicExport';
import type { OfflineComic } from '../reader/offlineLibrary';
export const comicDirectory = exportDirectory(breezeStorage, async () => {
  try {
    return (await pickDirectory({ requestLongTermAccess: false })).uri;
  } catch (error) {
    if (cancelled(error)) return null;
    throw error;
  }
});
export async function saveComicExports(items: OfflineComic[]) {
  await cleanup.recover();
  return exportComics(items, item =>
    saveArchive(
      exportName(item.title) + '.zip',
      async path => {
        await RNFS.writeFile(path, '', 'utf8');
        await writeComicZip(item, openDownloadFile, bytes =>
          RNFS.appendFile(path, Uint8Array.from(bytes).buffer),
        );
      },
      comicDirectory.read(),
    ),
  );
}
const root = RNFS.CachesDirectoryPath + '/breeze-reader-export';
const cleanup = new ComicImportStageCleanup(
  breezeStorage,
  async id => {
    const path = root + '/' + id;
    if (await RNFS.exists(path)) await RNFS.unlink(path);
  },
  'reader:backup:export-stages:v1',
);
export const recoverReaderExports = () => cleanup.recover();
function cancelled(error: unknown) {
  return isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED;
}
export async function saveReaderBackup(
  includeSources: boolean,
  includeDownloads: boolean,
  progress?: (done: number, total: number) => void,
) {
  await cleanup.recover();
  const bytes = exportReaderBackup(
    breezeStorage,
    includeSources,
    true,
    includeDownloads,
  );
  return saveArchive('Breeze-reader-' + Date.now() + '.zip', async path => {
    if (includeDownloads) await writeBackupFile(path, bytes, progress);
    else await RNFS.writeFile(path, Uint8Array.from(bytes).buffer);
  });
}
async function saveArchive(
  fileName: string,
  write: (path: string) => Promise<void>,
  initialUri?: string,
) {
  const id = quickCryptoBackend.randomUUID(),
    folder = root + '/' + id;
  const path = folder + '/' + fileName;
  if (await RNFS.exists(folder)) throw Error('Export folder exists');
  cleanup.begin(id);
  try {
    await RNFS.mkdir(folder);
    await write(path);
    const options = {
      sourceUris: ['file://' + folder + '/' + encodeURIComponent(fileName)],
      fileName,
      mimeType: 'application/zip',
      copy: true as const,
      ...(initialUri ? { initialUri } : {}),
    };
    const [saved] = await saveDocuments(options);
    if (!saved?.uri || saved.error) throw Error('Save failed');
    return true;
  } catch (error) {
    if (cancelled(error)) return false;
    throw error;
  } finally {
    await cleanup.finish(id);
  }
}
export async function pickReaderBackup(
  restoreSources: boolean,
  restoreSettings: boolean,
) {
  const copy = await pickHtyfComicZip().catch(error => {
    if (cancelled(error)) return null;
    throw error;
  });
  if (!copy) return null;
  let retained = false;
  try {
    const preview = prepareReaderRestore(
      breezeStorage,
      await readBackupFile(copy.path),
      restoreSources,
      restoreSettings,
      htyfDownloadQueue,
      downloadRestoreFiles(),
    );
    retained = !!preview.downloads;
    return { ...preview, dispose: retained ? copy.dispose : undefined };
  } finally {
    if (!retained) await copy.dispose();
  }
}
