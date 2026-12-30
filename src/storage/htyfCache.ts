import * as RNFS from '@dr.pogodin/react-native-fs';
import jssdk from '@htyf-mp/js-sdk';
import { breezeStorage } from './storage';
import { htyfAssetFiles } from './htyfAssetFiles';
import { CacheManager } from './cacheManager';

export const imageCache = new CacheManager(breezeStorage, {
  root: () => jssdk.getCachesDir(),
  exists: path => RNFS.exists(path),
  list: path => RNFS.readDir(path),
  // This uses the same per-file queue and version tracking as image recovery.
  remove: path => htyfAssetFiles.remove(path),
});
