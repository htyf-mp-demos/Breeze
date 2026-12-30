import * as RNFS from '@dr.pogodin/react-native-fs';
import { Buffer } from 'buffer';
import { extractComicTar } from './comicTar';
import jssdk from '@htyf-mp/js-sdk';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';
import {
  stageComicImport,
  type ComicImportStageFiles,
} from './comicImportStage';
import { ComicImportStageCleanup } from './comicImportStageCleanup';
import { breezeStorage } from '../storage/storage';

const cacheRoot = RNFS.CachesDirectoryPath.replace(/\/+$/, ''),
  parent = `${cacheRoot}/breeze-comic-import`;
const stageCleanup = new ComicImportStageCleanup(breezeStorage, async id => {
  const directory = `${parent}/${id}`;
  if (await RNFS.exists(directory)) await RNFS.unlink(directory);
});
/** 恢复上次中断或清理失败的导入缓存，不影响当前导入。 */
export const recoverHtyfComicImportStages = () => stageCleanup.recover();

/** 宿主原生解压到专用缓存目录；解压器负责拒绝穿越和符号链接。 */
export async function archiveFiles() {
  await stageCleanup.recover();
  const fs: ComicImportStageFiles = {
    async createTempDirectory() {
      const id = quickCryptoBackend.randomUUID(),
        directory = `${parent}/${id}`;
      if (await RNFS.exists(directory)) throw new Error('导入缓存目录已存在');
      stageCleanup.begin(id);
      try {
        await RNFS.mkdir(directory);
        return directory;
      } catch (error) {
        try {
          await stageCleanup.finish(id);
        } catch {
          /* 保留登记，下次恢复。 */
        }
        throw error;
      }
    },
    async extract(source, directory) {
      if (!/\.(tar|cbt)$/i.test(source)) {
        await jssdk.unzip(source, directory);
        return;
      }
      const prefix = directory + '/';
      await extractComicTar({
        size: (await RNFS.stat(source)).size,
        read: async (offset, length) =>
          Buffer.from(await RNFS.read(source, length, offset, 'ArrayBuffer')),
        create: async name => {
          const target = prefix + name;
          if (await RNFS.exists(target)) throw Error('Duplicate archive entry');
          await RNFS.mkdir(target.slice(0, target.lastIndexOf('/')));
          await RNFS.writeFile(target, '', 'utf8');
        },
        append: (name, bytes) =>
          RNFS.appendFile(prefix + name, Uint8Array.from(bytes).buffer),
      });
    },
    async listFiles(directory) {
      const output: string[] = [];
      const walk = async (relative: string) => {
        for (const item of await RNFS.readDir(
          relative ? `${directory}/${relative}` : directory,
        )) {
          const name = item.name;
          if (
            !name ||
            name === '.' ||
            name === '..' ||
            name.includes('/') ||
            name.includes('\\')
          )
            throw new Error('压缩包包含无效路径');
          const path = relative ? `${relative}/${name}` : name;
          if (item.isDirectory()) await walk(path);
          else if (item.isFile()) output.push(path);
          else throw new Error('压缩包包含不支持的文件类型');
        }
      };
      await walk('');
      return output;
    },
    async readText(path) {
      const stat = await RNFS.stat(path);
      if (stat.size > 16 * 1024 * 1024) throw new Error('漫画信息文件过大');
      return RNFS.readFile(path, 'utf8');
    },
    async removeTempDirectory(directory) {
      if (
        !directory.startsWith(`${parent}/`) ||
        directory.slice(parent.length + 1).includes('/')
      )
        throw new Error('无效的临时目录');
      await stageCleanup.finish(directory.slice(parent.length + 1));
    },
  };
  return fs;
}
export async function stageHtyfComicImport(zipPath: string) {
  return stageComicImport(zipPath, await archiveFiles());
}
