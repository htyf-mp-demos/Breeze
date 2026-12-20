import QuickCrypto from 'react-native-quick-crypto';
import type {AesCtrDecrypt} from './decodeComicPayload';
import type {AesCtrEncrypt} from './encodeComicPayload';

/** 复用宿主已有的原生加密模块；设备端兼容性需单独验证。 */
export const quickCryptoCtrDecrypt:AesCtrDecrypt=(data,key,iv)=>{
  const cipher=QuickCrypto.createDecipheriv('aes-256-ctr',key,iv);
  return QuickCrypto.Buffer.concat([cipher.update(QuickCrypto.Buffer.from(data)),cipher.final()]);
};
export const quickCryptoCtrEncrypt:AesCtrEncrypt=(data,key,iv)=>{
  const cipher=QuickCrypto.createCipheriv('aes-256-ctr',key,iv);
  return QuickCrypto.Buffer.concat([cipher.update(QuickCrypto.Buffer.from(data)),cipher.final()]);
};
