import {Image} from 'react-native';
import * as RNFS from '@dr.pogodin/react-native-fs';
import * as Font from 'expo-font';
import jssdk from '@htyf-mp/js-sdk';
import {createBundledFontLoader} from './bundledFontLoader';

export const loadReaderFont = createBundledFontLoader({
  cacheDirectory: () => jssdk.getCachesDir(),
  resolveAssetUri: source => Image.resolveAssetSource(source)?.uri ?? '',
  mkdir: path => RNFS.mkdir(path),
  writeBase64: (path, data) => RNFS.writeFile(path, data, 'base64'),
  loadFont: (family, uri) => Font.loadAsync(family, uri),
});
