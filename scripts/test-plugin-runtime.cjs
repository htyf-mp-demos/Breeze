// Compare the runtime with the matching checkout, including its original bridge and example bundle.
const { buildSync } = require('esbuild');
const { mkdtempSync, readdirSync, rmSync, existsSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { spawnSync } = require('node:child_process');
const root = resolve(__dirname, '..');
const source = resolve(process.argv[2] || process.env.BREEZE_SOURCE || root);
if (!existsSync(join(source, 'rust/rquickjs_playground/js/62_bridge.js')))
  throw Error(
    '用法: node scripts/test-plugin-runtime.cjs <原版 Breeze 源码目录>',
  );
const names = [
  'bridgeBindings.test.mjs',
  'bridgeContract.test.mjs',
  'bridgeTasks.test.mjs',
  'bundleDispatcher.test.mjs',
  'cacheRoutes.test.mjs',
  'configRoutes.test.mjs',
  'pluginRuntime.test.ts',
  'builtinPlugins.test.ts',
  'pluginWarmup.test.mjs',
  'pluginRegistry.test.ts',
  'pluginSettings.test.ts',
  'breezeBindings.test.ts',
];
const output = mkdtempSync(join(tmpdir(), 'breeze-plugins-'));
try {
  buildSync({
    entryPoints: names.map(name => join(root, 'tests', name)),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outExtension: { '.js': '.cjs' },
    outdir: output,
    logLevel: 'warning',
  });
  const files = readdirSync(output)
    .filter(name => name.endsWith('.test.cjs'))
    .sort()
    .map(name => join(output, name));
  if (files.length !== names.length) throw Error('插件测试打包数量不匹配');
  const result = spawnSync(process.execPath, ['--test', ...files], {
    stdio: 'inherit',
    cwd: root,
    env: { ...process.env, BREEZE_SOURCE: source },
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(output, { recursive: true, force: true });
}
