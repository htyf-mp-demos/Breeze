import type {SyncBridgeRoute} from './bridgeBindings';

/** 目标原生加密模块使用的同步摘要及随机数接口。 */
export interface CryptoBackend {
  digest(algorithm: string, input: Uint8Array): {hex: string; base64: string};
  hmac(algorithm: string, key: Uint8Array, input: Uint8Array): {hex: string; base64: string};
  randomBytes(size: number): Uint8Array;
  randomUUID(): string;
  pbkdf2(password: Uint8Array, salt: Uint8Array, iterations: number, length: number): {hex: string; base64: string};
  timingSafeEqual(left: Uint8Array, right: Uint8Array): boolean;
  aes(mode: 'ecb' | 'cbc' | 'gcm', encrypt: boolean, data: Uint8Array, key: Uint8Array, iv: Uint8Array, aad: Uint8Array | null): {base64: string};
}

function byteArray(value: unknown): Uint8Array {
  if (!Array.isArray(value) || value.some(item => !Number.isInteger(item) || item < 0 || item > 255)) throw new TypeError('加密输入必须是字节数组');
  return Uint8Array.from(value);
}

/** 生成同步加密路由；密钥和结果仅在当前调用中传递。 */
export function createCryptoRoutes(backend: CryptoBackend): ReadonlyMap<string, SyncBridgeRoute> {
  const routes = new Map<string, SyncBridgeRoute>();
  for (const alg of ['sha1', 'sha256', 'sha512']) {
    routes.set(`crypto.digest.${alg}`, args => backend.digest(alg, byteArray(args[0])));
    routes.set(`crypto.hmac.${alg}`, args => backend.hmac(alg, byteArray(args[0]), byteArray(args[1])));
  }
  routes.set('crypto.randomBytes', args => {
    const size = args[0];
    if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 0) throw new TypeError('随机字节长度无效');
    return Array.from(backend.randomBytes(size));
  });
  routes.set('crypto.randomUUID', () => ({uuid: backend.randomUUID()}));
  routes.set('crypto.pbkdf2', args => {
    const iterations = args[2], length = args[3];
    if (typeof iterations !== 'number' || !Number.isSafeInteger(iterations) || iterations <= 0 || typeof length !== 'number' || !Number.isSafeInteger(length) || length < 0) throw new TypeError('PBKDF2 参数无效');
    return backend.pbkdf2(byteArray(args[0]), byteArray(args[1]), iterations, length);
  });
  routes.set('crypto.equal', args => ({equal: backend.timingSafeEqual(byteArray(args[0]), byteArray(args[1]))}));
  for (const mode of ['cbc', 'gcm'] as const) {
    for (const encrypt of [true, false]) {
      routes.set(`crypto.aes.${mode}.${encrypt ? 'encrypt' : 'decrypt'}`, args =>
        backend.aes(mode, encrypt, byteArray(args[0]), byteArray(args[1]), byteArray(args[2]), args[3] == null ? null : byteArray(args[3])));
    }
  }
  return routes;
}

/** 在源 polyfill 前执行，为同步摘要、HMAC 和随机数安装宿主调用入口。 */
export const CRYPTO_BOOTSTRAP = `(() => {
  function call(route, args) {
    const raw = __host_call(route, JSON.stringify(args));
    const response = JSON.parse(raw);
    if (!response.ok) throw new Error(response.errorInfo?.message || response.error || 'crypto failed');
    return response.data;
  }
  for (const alg of ['sha1', 'sha256', 'sha512']) {
    globalThis['__crypto_' + alg + '_bytes'] = data => call('crypto.digest.' + alg, [data]);
    globalThis['__crypto_hmac_' + alg + '_bytes'] = (key, data) => call('crypto.hmac.' + alg, [key, data]);
  }
  globalThis.__crypto_random_bytes = size => call('crypto.randomBytes', [size]);
  globalThis.__crypto_random_uuid_v4 = () => call('crypto.randomUUID', []);
  globalThis.__crypto_pbkdf2_sha256_bytes = (password, salt, iterations, length) => call('crypto.pbkdf2', [password, salt, iterations, length]);
  globalThis.__crypto_timing_safe_equal_bytes = (left, right) => call('crypto.equal', [left, right]);
  for (const mode of ['cbc', 'gcm']) for (const op of ['encrypt', 'decrypt']) {
    const name = mode === 'cbc' ? '__crypto_aes_cbc_pkcs7_' + op + '_bytes' : '__crypto_aes_gcm_' + op + '_bytes';
    globalThis[name] = (data, key, iv, aad) => call('crypto.aes.' + mode + '.' + op, [data, key, iv, aad ?? null]);
  }
})();`;
