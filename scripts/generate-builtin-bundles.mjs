import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';

// 显式传入构建时取得的 bundle；不访问网络，也不修改源工程。
const [, , bikaPath, jmPath] = process.argv;
if (!bikaPath || !jmPath) throw new Error('用法：node generate-builtin-bundles.mjs <bika.bundle.cjs> <jm.bundle.cjs>');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const inputs = [
  {id:'0a0e5858-a467-4702-994a-79e608a4589d', name:'Bika', path:bikaPath, url:'https://cdn.jsdelivr.net/npm/breeze-plugin-bika-comic@latest/dist/breeze-plugin-bika-comic.bundle.cjs'},
  {id:'bf99008d-010b-4f17-ac7c-61a9b57dc3d9', name:'JM', path:jmPath, url:'https://cdn.jsdelivr.net/npm/breeze-plugin-jm-comic@latest/dist/breeze-plugin-jm-comic.bundle.cjs'},
];
const bundles = {}, manifest = [];
for (const input of inputs) {
  const bytes = await readFile(input.path);
  if (!bytes.length) throw new Error(`${input.name} bundle 为空`);
  const text = new TextDecoder('utf-8', {fatal:true}).decode(bytes);
  bundles[input.id] = text;
  manifest.push({id:input.id, name:input.name, source:input.url, sha256:createHash('sha256').update(bytes).digest('hex'), bytes:bytes.length});
}
await writeFile(resolve(root,'src/plugin/builtinBundles.generated.ts'), `// 由 scripts/generate-builtin-bundles.mjs 生成；来源和摘要见 .htyf-migration/builtin-bundles.json。\nexport const BUILTIN_BUNDLES: Readonly<Record<string, string>> = Object.freeze(${JSON.stringify(bundles)});\n`);
await writeFile(resolve(root,'.htyf-migration/builtin-bundles.json'), JSON.stringify({description:'构建时内置图源快照；@latest 地址不保证可重现，更新前应记录具体版本和许可信息。', entries:manifest}, null, 2) + '\n');
