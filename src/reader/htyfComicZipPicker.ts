import { Platform } from 'react-native';
import jssdk from '@htyf-mp/js-sdk';
import { keepLocalCopy } from '@react-native-documents/picker';
import * as RNFS from '@dr.pogodin/react-native-fs';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';
import { comicImportCopyPath } from './comicImportCopyPath';
import { ComicImportStageCleanup } from './comicImportStageCleanup';
import { breezeStorage } from '../storage/storage';

const root = RNFS.CachesDirectoryPath.replace(/\/+$/, '');
const uuid = '[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const copyIdentity = new RegExp(
  `^${uuid}/breeze-comic-${uuid}\\.(?:zip|tar)$`,
  'i',
);
const copyCleanup = new ComicImportStageCleanup(
  breezeStorage,
  async id => {
    const path = `${root}/${id}`;
    if (await RNFS.exists(path)) await RNFS.unlink(path);
  },
  'reader:comic-import:picker-copies:v1',
  id => copyIdentity.test(id),
);
/** 清理上次中断时已登记的选择器副本，其他缓存文件不受影响。 */
export const recoverHtyfComicZipCopies = () => copyCleanup.recover();

/** 把系统选择的 URI 复制到应用缓存，避免文件权限在异步解压时失效。 */
export async function pickHtyfComicZip(
  includeCbz = false,
): Promise<{
  path: string;
  title: string;
  dispose: () => Promise<void>;
} | null> {
  await copyCleanup.recover();
  const [file] = await jssdk.pickDocument({
    type: includeCbz
      ? Platform.OS === 'ios'
        ? 'public.data'
        : '*/*'
      : Platform.OS === 'ios'
        ? 'public.zip-archive'
        : 'application/zip',
    allowMultiSelection: false,
  });
  if (!file) return null;
  if (includeCbz && file.name && !/\.(zip|cbz|tar|cbt)$/i.test(file.name))
    throw Error('Unsupported archive');
  const extension =
    includeCbz && /\.(tar|cbt)$/i.test(file.name ?? '') ? 'tar' : 'zip';
  const name = `breeze-comic-${quickCryptoBackend.randomUUID()}.${extension}`,
    [result] = await keepLocalCopy({
      destination: 'cachesDirectory',
      files: [{ uri: file.uri, fileName: name }],
    });
  if (result.status !== 'success')
    throw new Error(`读取压缩包失败：${result.copyError}`);
  const { path } = comicImportCopyPath(result.localUri, root, name),
    id = path.slice(root.length + 1);
  copyCleanup.begin(id);
  return {
    path,
    title: String(file.name ?? '')
      .replace(/\.[^.]+$/, '')
      .trim(),
    dispose: () => copyCleanup.finish(id),
  };
}
