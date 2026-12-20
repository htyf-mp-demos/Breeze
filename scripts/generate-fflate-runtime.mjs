import {readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const input=process.argv[2];
if(!input)throw new Error('用法：node generate-fflate-runtime.mjs <fflate/umd/index.js>');
const bytes=await readFile(input),source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
const wrapped=`(function(){var module=undefined,exports=undefined,define=undefined,self=globalThis;${source}\n})();`;
await writeFile(resolve(root,'src/plugin/fflateRuntime.generated.ts'),`// fflate 0.8.3 UMD，来源及许可证见 src/vendor/fflate。\nexport const FFLATE_RUNTIME = ${JSON.stringify(wrapped)};\n`);
console.log(`fflate UMD SHA-256: ${createHash('sha256').update(bytes).digest('hex')}`);
