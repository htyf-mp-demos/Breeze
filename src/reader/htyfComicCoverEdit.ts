import jssdk from '@htyf-mp/js-sdk';
import { launchImageLibrary } from 'react-native-image-picker';
import * as RNFS from '@dr.pogodin/react-native-fs';
import { Buffer } from 'buffer';
import { replaceComicCover } from './comicCoverEdit';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';
import { offlineLibrary, serialOffline } from './htyfOfflineLibrary';
import type { OfflineComic } from './offlineLibrary';
import { editLocked } from './comicEdit';
import { htyfDownloadQueue } from './htyfDownloadQueue';
import { backupAssetPaths } from '../storage/backupAssetPaths';
import { downloadFilePath } from '../storage/htyfDownloadBackup';
import { offlineChapterIsJm } from './offlineLibrary';
async function pagePath(comic: OfflineComic, index: number, page: number) {
  const item = comic.chapters[index],
    doc = item.snapshot.docs[page];
  if (doc.extern.downloadSkipped === true) throw Error('Skipped image');
  const { name, legacy } = backupAssetPaths({
    from: comic.source,
    comicId: comic.comicId,
    chapterId: item.snapshot.epId,
    storageChapterId: doc.storageChapterId,
    path: doc.path,
    isCover: false,
    jmDecoded: offlineChapterIsJm(item, comic.source),
  });
  return downloadFilePath(name, new Map([[name, legacy]]));
}
export async function resolveEditPage(
  comic: OfflineComic,
  index: number,
  page: number,
) {
  return 'file://' + (await pagePath(comic, index, page));
}
export async function changeComicCover(
  comic: OfflineComic,
  selection?: { chapter: number; page: number },
) {
  let path = '';
  if (!selection) {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      assetRepresentationMode: 'compatible',
    });
    if (result.didCancel) return null;
    const uri = result.assets?.[0]?.uri;
    if (!uri?.startsWith('file:///')) throw Error('No local photo');
    path = decodeURIComponent(uri.slice(7));
  }
  return serialOffline(comic.source, comic.comicId, async () => {
    if (selection)
      path = await pagePath(comic, selection.chapter, selection.page);
    return replaceComicCover(
      comic,
      path,
      jssdk.getDocumentDir() + '/breeze/download',
      quickCryptoBackend.randomUUID(),
      {
        exists: file => RNFS.exists(file),
        mkdir: file => RNFS.mkdir(file),
        remove: file => RNFS.unlink(file),
        size: async file => (await RNFS.stat(file)).size,
        header: async file =>
          Buffer.from(await RNFS.read(file, 12, 0, 'ArrayBuffer')).toString(
            'hex',
          ),
        copy: (from, to) => RNFS.copyFile(from, to),
        move: (from, to) => RNFS.moveFile(from, to),
      },
      change => {
        if (editLocked(comic, htyfDownloadQueue.list()))
          throw Error('Pending downloads');
        return offlineLibrary.edit(comic, change);
      },
    );
  });
}
