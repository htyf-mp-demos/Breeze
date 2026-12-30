import jssdk from '@htyf-mp/js-sdk';
import { errorCodes, isErrorWithCode } from '@react-native-documents/picker';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';
import { pickHtyfComicZip } from './htyfComicZipPicker';
import { archiveFiles } from './htyfComicImportStage';
import { importHtyfStagedComic } from './htyfComicImport';
import { withChapterArchive } from './scanChapterArchive';
import { planLocalArchive } from './localArchivePlan';
export async function importExternalComic(
  english: boolean,
  onStart: () => void,
) {
  const copy = await pickHtyfComicZip(true).catch(error => {
    if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED)
      return null;
    throw error;
  });
  if (!copy) return null;
  try {
    onStart();
    const title = copy.title || (english ? 'Local comic' : '本地漫画');
    return await withChapterArchive(
      await archiveFiles(),
      copy.path,
      title,
      english ? 'Uncategorized' : '未分类',
      async (chapters, cover, directories) => {
        const { directory, plan } = planLocalArchive({
          title,
          chapters,
          cover,
          directories,
          uuid: () => quickCryptoBackend.randomUUID(),
          now: new Date(),
        });
        await importHtyfStagedComic({
          staged: { directory, plan },
          downloadRoot: jssdk.getDocumentDir() + '/breeze/download',
          expectedRecord: null,
          jmDecoded: false,
        });
        return {
          title,
          chapters: chapters.length,
          images: chapters.reduce((n, chapter) => n + chapter.photos.length, 0),
        };
      },
    );
  } finally {
    await copy.dispose().catch(() => {});
  }
}
