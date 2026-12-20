import QuickCrypto from 'react-native-quick-crypto';
import type {CryptoBackend} from './cryptoBridge';

/** 使用 HTYF 已固定的原生 Quick Crypto 实现摘要、HMAC 和安全随机数。 */
export const quickCryptoBackend: CryptoBackend = {
  digest(algorithm, input) {
    return {
      hex: QuickCrypto.createHash(algorithm).update(input).digest('hex'),
      base64: QuickCrypto.createHash(algorithm).update(input).digest('base64'),
    };
  },
  hmac(algorithm, key, input) {
    return {
      hex: QuickCrypto.createHmac(algorithm, key).update(input).digest('hex'),
      base64: QuickCrypto.createHmac(algorithm, key).update(input).digest('base64'),
    };
  },
  randomBytes: size => QuickCrypto.randomBytes(size),
  randomUUID: () => QuickCrypto.randomUUID(),
  pbkdf2(password, salt, iterations, length) {
    const result = QuickCrypto.pbkdf2Sync(password, salt, iterations, length, 'sha256');
    return {hex: result.toString('hex'), base64: result.toString('base64')};
  },
  timingSafeEqual(left, right) {
    return left.length === right.length && QuickCrypto.timingSafeEqual(left, right);
  },
  aes(mode, encrypt, input, key, iv, aad) {
    if (!(mode === 'gcm' ? [16, 32] : [16, 24, 32]).includes(key.length)) throw new Error('AES key 长度无效');
    if (iv.length !== (mode === 'gcm' ? 12 : mode === 'ecb' ? 0 : 16)) throw new Error('AES IV 长度无效');
    if (mode === 'gcm' && !encrypt && input.length < 16) throw new Error('AES-GCM 数据缺少认证标签');
    const cipher = encrypt
      ? QuickCrypto.createCipheriv(`aes-${key.length * 8}-${mode}`, key, iv)
      : QuickCrypto.createDecipheriv(`aes-${key.length * 8}-${mode}`, key, iv);
    const bytes = QuickCrypto.Buffer.from(input);
    if (mode === 'gcm') {
      if (aad) cipher.setAAD(QuickCrypto.Buffer.from(aad));
      if (!encrypt) cipher.setAuthTag(bytes.subarray(bytes.length - 16));
    }
    const payload = mode === 'gcm' && !encrypt ? bytes.subarray(0, bytes.length - 16) : bytes;
    const chunks = [cipher.update(payload), cipher.final()];
    if (mode === 'gcm' && encrypt) chunks.push(cipher.getAuthTag());
    return {base64: QuickCrypto.Buffer.concat(chunks).toString('base64')};
  },
};
