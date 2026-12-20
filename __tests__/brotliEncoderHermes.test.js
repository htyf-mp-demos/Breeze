const {spawnSync} = require('child_process');
const path = require('path');

test('Brotli 编码器可在函数源码不可用时加载并生成可解压数据', () => {
  const encoderPath = path.resolve(__dirname, '../vendor/brotli/build/encode.js');
  const script = `
    const zlib = require('zlib');
    Function.prototype.toString = () => 'function () { [native code] }';
    const encoder = require(${JSON.stringify(encoderPath)});
    const input = Buffer.from('漫画 sync test');
    const src = encoder._malloc(input.length);
    const dst = encoder._malloc(1024);
    encoder.HEAPU8.set(input, src);
    const length = encoder._encode(11, 24, 0, input.length, src, 1024, dst);
    const decoded = zlib.brotliDecompressSync(Buffer.from(encoder.HEAPU8.slice(dst, dst + length)));
    encoder._free(src);
    encoder._free(dst);
    if (!decoded.equals(input)) throw new Error('Brotli round trip failed');
  `;
  const result = spawnSync(process.execPath, ['-e', script], {encoding: 'utf8'});
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
});
