import QuickCrypto from 'react-native-quick-crypto';
import type {S3Crypto} from './s3Signature';

/** 使用宿主现有原生模块，移动端 SHA-256/HMAC 结果仍需设备验证。 */
export const quickCryptoS3:S3Crypto={
 sha256:data=>QuickCrypto.createHash('sha256').update(QuickCrypto.Buffer.from(data)).digest(),
 hmac:(key,data)=>QuickCrypto.createHmac('sha256',QuickCrypto.Buffer.from(key)).update(QuickCrypto.Buffer.from(data)).digest(),
};
