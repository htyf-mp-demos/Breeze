import * as RNFS from '@dr.pogodin/react-native-fs';
import {AssetFiles, type AssetFileSystem} from './assetFiles';

/** HTYF 内置 RNFS 文件系统适配；缓存和下载根目录由调用方从宿主获取。 */
const nativeFiles: AssetFileSystem = {
  async size(path) { return await RNFS.exists(path) ? (await RNFS.stat(path)).size : null; },
  async read(path) { return new Uint8Array(await RNFS.readFile(path, 'ArrayBuffer')); },
  mkdir: path => RNFS.mkdir(path),
  async write(path, bytes) { await RNFS.writeFile(path, Uint8Array.from(bytes).buffer); },
  move: (from, to) => RNFS.moveFile(from, to),
  remove: path => RNFS.unlink(path),
};

/** 图源图片共用的文件读写服务。 */
export const htyfAssetFiles = new AssetFiles(nativeFiles);
