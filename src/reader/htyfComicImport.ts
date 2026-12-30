import * as RNFS from '@dr.pogodin/react-native-fs';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';
import { coordinateComicImport } from './comicImportCoordination';
import { executeComicImport } from './comicImportExecute';
import { planComicImportWrites } from './comicImportWritePlan';
import { recoverComicImport } from './comicImportTransaction';
import { createHtyfComicImportTransaction } from './htyfComicImportTransaction';
import { htyfDownloadAssetCandidates } from './htyfAssetPaths';
import { htyfDownloadQueue } from './htyfDownloadQueue';
import { serialOffline } from './htyfOfflineLibrary';
import type { StagedComicImport } from './comicImportStage';

/** 调用前需完成覆盖确认，并传入确认时读取的原始索引快照及确认过的图片类型。 */
export async function importHtyfStagedComic(options: {
  staged: Pick<StagedComicImport, 'plan' | 'directory'>;
  downloadRoot: string;
  expectedRecord: string | null;
  jmDecoded: boolean;
}): Promise<void> {
  const { staged, downloadRoot } = options,
    identity = { source: staged.plan.source, comicId: staged.plan.comicId };
  const { targets, io } = createHtyfComicImportTransaction(
    identity,
    downloadRoot,
  );
  const planned = planComicImportWrites(staged.plan, {
    now: new Date(),
    jmDecoded: options.jmDecoded,
    pathFor: item => {
      const candidate = htyfDownloadAssetCandidates({
        root: downloadRoot,
        from: item.source,
        comicId: item.comicId,
        chapterId: item.chapterId,
        storageChapterId: item.storageChapterId,
        path: item.path,
        isCover: item.isCover,
        jmDecoded: item.jmDecoded,
      })[0];
      if (!candidate) throw new Error('下载图片路径无效');
      return candidate.path;
    },
  });
  await coordinateComicImport({
    identity,
    queue: htyfDownloadQueue,
    lock: serialOffline,
    recover: async () => {
      await recoverComicImport(io);
    },
    write: () =>
      executeComicImport({
        stageDirectory: staged.directory,
        record: planned.record,
        copies: planned.copies,
        targets,
        token: quickCryptoBackend.randomUUID(),
        expectedRecord: options.expectedRecord,
        io,
        files: {
          async createDirectory(path) {
            if (await RNFS.exists(path)) throw new Error('导入暂存目录已存在');
            await RNFS.mkdir(path);
          },
          async createParents(path) {
            await RNFS.mkdir(path.slice(0, path.lastIndexOf('/')));
          },
          async copyFile(source, target) {
            const original = await RNFS.stat(source);
            if (!original.isFile() || original.size <= 0)
              throw Error('Missing image');
            await RNFS.copyFile(source, target);
            if ((await RNFS.stat(target)).size !== original.size)
              throw Error('Incomplete image copy');
          },
          async remove(path) {
            await RNFS.unlink(path);
          },
        },
      }),
  });
}
