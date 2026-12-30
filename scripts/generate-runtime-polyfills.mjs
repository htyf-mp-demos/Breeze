/** 将 Breeze 运行时的无宿主文件系统 polyfill 快照为可打包的 TS 字符串。 */
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const target = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2];
if (!source) throw new Error('用法: node scripts/generate-runtime-polyfills.mjs <Breeze 源目录>');
const sourceDir = path.join(path.resolve(source), 'rust/rquickjs_playground/js');
const names = ['04_runtime_base_polyfills.js', '00_bootstrap.js', '05_structured_clone.js', '06_url.js', '06b_url_rust_patch.js', '07_intl.js', '10_headers.js', '20_abort.js', '30_fetch.js', '35_fronting.js', '60_native.js', '62_bridge.js', '63_stack_hook.js', '65_console.js', '70_temporal.js'];
const manifest = {};
const scripts = [];
for (const name of names) {
  let contents = await readFile(path.join(sourceDir, name), 'utf8');
  manifest[name] = createHash('sha256').update(contents).digest('hex');
  if (name === '04_runtime_base_polyfills.js') {
    // QuickJS 只允许 65534 个参数；源 TextDecoder 的 65535 字符块会溢出。
    const original = 'Math.min(256*256,c.length+1)';
    const count = contents.split(original).length - 1;
    if (count !== 1) throw new Error(`TextDecoder 适配位置变化：期望 1 处，实际 ${count} 处`);
    contents = contents.replaceAll(original, 'Math.min(32768,c.length+1)');
  }
  scripts.push(contents);
}
const runtime = await readFile(path.join(path.resolve(source), 'rust/rquickjs_playground/src/web_runtime.rs'), 'utf8');
const match = runtime.match(/const WEB_REQUIRE_POLYFILL: &str = r#"([\s\S]*?)"#;/);
if (!match) throw new Error('未找到源 WEB_REQUIRE_POLYFILL');
manifest['WEB_REQUIRE_POLYFILL'] = createHash('sha256').update(match[1]).digest('hex');
scripts.push(match[1]);
const exportsSource = await readFile(path.join(sourceDir, '99_exports.js'), 'utf8');
manifest['99_exports.js'] = createHash('sha256').update(exportsSource).digest('hex');
scripts.push(exportsSource);
const code = `// 由 scripts/generate-runtime-polyfills.mjs 生成，源文件哈希见 .htyf-migration/polyfill-manifest.json。\n/** 源端无文件系统模式下按顺序执行的 polyfill。 */\nexport const SOURCE_POLYFILLS: readonly string[] = ${JSON.stringify(scripts)};\n`;
await writeFile(path.join(target, 'src/plugin/sourcePolyfills.generated.ts'), code);
await writeFile(path.join(target, '.htyf-migration/polyfill-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
