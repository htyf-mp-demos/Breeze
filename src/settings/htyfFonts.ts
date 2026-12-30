import { Buffer } from 'buffer';
import { Platform } from 'react-native';
import * as RNFS from '@dr.pogodin/react-native-fs';
import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
} from '@react-native-documents/picker';
import * as Font from 'expo-font';
import jssdk from '@htyf-mp/js-sdk';
import { quickCryptoBackend } from '../plugin/quickCryptoBackend';
import { breezeStorage } from '../storage/storage';
import { createFontProfile } from './fontProfile';

function directory() {
  const root = jssdk.getDocumentDir().replace(/\/+$/, '');
  if (!root.startsWith('/') || root.split('/').includes('..'))
    throw Error('Missing document root');
  return root + '/breeze/fonts';
}
export const userFonts = createFontProfile({
  storage: breezeStorage,
  directory,
  id: () => quickCryptoBackend.randomUUID(),
  async pick() {
    try {
      const [file] = await jssdk.pickDocument({
        type: Platform.OS === 'ios' ? 'public.font' : '*/*',
        allowMultiSelection: false,
      });
      if (!file) return null;
      return { uri: file.uri, name: file.name ?? '', size: file.size };
    } catch (error) {
      if (
        isErrorWithCode(error) &&
        error.code === errorCodes.OPERATION_CANCELED
      )
        return null;
      throw error;
    }
  },
  async copy(uri, path, size) {
    await RNFS.mkdir(directory());
    const fileName =
      'breeze-font-' + quickCryptoBackend.randomUUID() + path.slice(-4);
    const [result] = await keepLocalCopy({
      destination: 'cachesDirectory',
      files: [{ uri, fileName }],
    });
    if (result.status !== 'success' || !result.localUri.startsWith('file://'))
      throw Error('Font copy failed');
    const temp = decodeURIComponent(result.localUri.slice(7)),
      prefix = RNFS.CachesDirectoryPath.replace(/\/+$/, '') + '/';
    const parts = temp.slice(prefix.length).split('/');
    if (
      !temp.startsWith(prefix) ||
      parts.length !== 2 ||
      !/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(parts[0]) ||
      parts[1] !== fileName
    )
      throw Error('Invalid font path');
    try {
      const expected = Number((await RNFS.stat(temp)).size);
      if (!expected || (size != null && size > 0 && size !== expected))
        throw Error('Incomplete font file');
      await RNFS.copyFile(temp, path);
      if (Number((await RNFS.stat(path)).size) !== expected)
        throw Error('Incomplete font copy');
    } finally {
      await RNFS.unlink(temp).catch(() => {});
    }
  },
  async load(family, path) {
    if (!(await RNFS.exists(path))) throw Error('Missing font');
    const header = Buffer.from(await RNFS.read(path, 12, 0, 'ArrayBuffer'));
    if (
      header.length !== 12 ||
      ![0x00010000, 0x4f54544f, 0x74746366, 0x74727565].includes(
        header.readUInt32BE(0),
      )
    )
      throw Error('Invalid font header');
    await Font.loadAsync(family, 'file://' + path);
  },
  async remove(path) {
    if (await RNFS.exists(path)) await RNFS.unlink(path);
  },
});
