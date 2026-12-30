import jssdk from '@htyf-mp/js-sdk';
import * as RNFS from '@dr.pogodin/react-native-fs';
import { launchImageLibrary } from 'react-native-image-picker';
import { errorCodes, isErrorWithCode } from '@react-native-documents/picker';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';
import { downloadFilePath } from '../storage/htyfDownloadBackup';
import { validLegacyAsset } from '../storage/backupAssetPaths';
import { offlineLibrary, serialOffline } from './htyfOfflineLibrary';
import type { OfflineComic } from './offlineLibrary';
import { htyfDownloadQueue } from './htyfDownloadQueue';
import { editLocked } from './comicEdit';
import {
  editDownloadedPages,
  type EditorAction,
  type PreparedAction,
  type EditFiles,
} from './comicPageEdit';
import { pickHtyfComicZip } from './htyfComicZipPicker';
import { archiveFiles } from './htyfComicImportStage';
import { withChapterArchive } from './scanChapterArchive';
function absolute(name: string) {
  if (
    !/^downloads\/(?:jm-decoder-v2\/)?f_\d+\/f_\d+\/f_\d+\/f_\d+$/.test(name) &&
    !validLegacyAsset(name)
  )
    throw Error('Invalid asset');
  return (
    jssdk.getDocumentDir().replace(/\/+$/, '') +
    '/breeze/download' +
    name.slice('downloads'.length)
  );
}
const files: EditFiles = {
  id: () => quickCryptoBackend.randomUUID(),
  locate: ({ name, legacy }) =>
    downloadFilePath(name, new Map([[name, legacy]])),
  exists: name => RNFS.exists(absolute(name)),
  async copy(input, name) {
    const path = absolute(name),
      tmp = path + '.part-' + quickCryptoBackend.randomUUID();
    const stat = await RNFS.stat(input);
    if (!stat.isFile() || stat.size <= 0) throw Error('Missing image');
    await RNFS.mkdir(path.slice(0, path.lastIndexOf('/')));
    try {
      await RNFS.copyFile(input, tmp);
      if (
        (await RNFS.stat(tmp)).size !== stat.size ||
        (await RNFS.exists(path))
      )
        throw Error('Image changed');
      await RNFS.moveFile(tmp, path);
    } catch (error) {
      await RNFS.unlink(tmp).catch(() => {});
      throw error;
    }
  },
  async remove(name) {
    const path = absolute(name);
    if ((await RNFS.exists(path)) && (await RNFS.stat(path)).isFile())
      await RNFS.unlink(path);
  },
};
export async function savePageEdit(
  comic: OfflineComic,
  edit: EditorAction,
  english: boolean,
) {
  const locked = () => editLocked(comic, htyfDownloadQueue.list());
  const save = (change: PreparedAction) =>
    serialOffline(comic.source, comic.comicId, async () => {
      if (locked()) throw Error('Pending downloads');
      return editDownloadedPages(comic, change, files, update => {
        if (locked()) throw Error('Pending downloads');
        return offlineLibrary.edit(comic, update);
      });
    });
  if (edit.kind === 'photos') {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 0,
      assetRepresentationMode: 'compatible',
    });
    if (result.didCancel) return null;
    if (!result.assets?.length) throw Error('No photos');
    const photos = result.assets.map(asset => {
      if (!asset.uri?.startsWith('file:///')) throw Error('No local image');
      const path = decodeURIComponent(asset.uri.slice(7));
      return {
        name: asset.fileName || path.split('/').pop() || 'photo.jpg',
        path,
      };
    });
    return save({ ...edit, photos });
  }
  if (edit.kind === 'archive') {
    const copy = await pickHtyfComicZip(true).catch(error => {
      if (
        isErrorWithCode(error) &&
        error.code === errorCodes.OPERATION_CANCELED
      )
        return null;
      throw error;
    });
    if (!copy) return null;
    try {
      return await withChapterArchive(
        await archiveFiles(),
        copy.path,
        copy.title || comic.title,
        english ? 'Uncategorized' : '未分类',
        chapters => save({ kind: 'archive', chapters }),
      );
    } finally {
      await copy.dispose().catch(() => {});
    }
  }
  return save(edit);
}
