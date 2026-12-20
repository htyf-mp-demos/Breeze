import QuickCrypto from 'react-native-quick-crypto';
import {fetchReadSnapshot, type ReadPlugin, type ReadSnapshotRequest} from './readSnapshot';

/** 使用源端一致的 MD5 文件夹标识调用插件阅读快照。 */
export function fetchHtyfReadSnapshot(plugin: ReadPlugin, request: Omit<ReadSnapshotRequest, 'hashChapterId'>) {
  return fetchReadSnapshot(plugin, {...request, hashChapterId: id => QuickCrypto.createHash('md5').update(id).digest('hex')});
}
