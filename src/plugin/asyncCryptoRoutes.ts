import type {BridgeRoute} from './bridgeTasks';
import type {CryptoBackend} from './cryptoBridge';

function bytes(value: unknown): Uint8Array {
  if (!Array.isArray(value) || value.some(v => !Number.isInteger(v) || v < 0 || v > 255)) throw new TypeError('加密输入必须是字节数组');
  return Uint8Array.from(value);
}
function fromBase64(input: string): number[] {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input)) throw new Error('base64 无效');
  const out: number[] = [];
  for (let i = 0; i < input.length; i += 4) {
    const a = alphabet.indexOf(input[i]), b = alphabet.indexOf(input[i + 1]);
    const c = input[i + 2] === '=' ? 0 : alphabet.indexOf(input[i + 2]);
    const d = input[i + 3] === '=' ? 0 : alphabet.indexOf(input[i + 3]);
    out.push((a << 2) | (b >> 4));
    if (input[i + 2] !== '=') out.push(((b & 15) << 4) | (c >> 2));
    if (input[i + 3] !== '=') out.push(((c & 3) << 6) | d);
  }
  return out;
}
const binary = (data: number[]) => ({__breezeBinaryResult: data});

/** 异步二进制加密路由；结果由沙箱适配层转入本上下文缓冲池。 */
export function createAsyncCryptoRoutes(backend: CryptoBackend): ReadonlyMap<string, BridgeRoute> {
  const routes = new Map<string, BridgeRoute>();
  for (const algorithm of ['md5', 'sha1', 'sha256', 'sha512']) {
    routes.set(`crypto.${algorithm}`, args => backend.digest(algorithm, bytes(args[0])).hex);
    if (algorithm !== 'md5') routes.set(`crypto.hmac_${algorithm}`, args => backend.hmac(algorithm, bytes(args[0]), bytes(args[1])).hex);
  }
  for (const mode of ['ecb', 'cbc', 'gcm'] as const) for (const encrypt of [true, false]) {
    const name = `crypto.aes_${mode}${mode === 'gcm' ? '' : '_pkcs7'}_${encrypt ? 'encrypt' : 'decrypt'}`;
    routes.set(name, args => binary(fromBase64(backend.aes(mode, encrypt, bytes(args[0]), bytes(args[1]), mode === 'ecb' ? new Uint8Array(0) : bytes(args[2]), args[3] == null ? null : bytes(args[3])).base64)));
  }
  return routes;
}
