// 打包 Node 测试及其 TypeScript 依赖，避免 Jest 漏掉阅读图片管线测试。
const {buildSync}=require('esbuild');
const {mkdtempSync,readdirSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const {spawnSync}=require('node:child_process');
const root=resolve(__dirname,'..'),tests=join(root,'tests');
const names=['assetFiles.test.mjs','imageLoader.test.mjs','imagePrefetch.test.ts','readImageService.test.ts','readerImageFailure.test.mjs','readerImageLoadSession.test.ts','readyReaderImages.test.mjs','saveReaderImage.test.ts'];
const output=mkdtempSync(join(tmpdir(),'breeze-reader-images-'));
try{
 buildSync({entryPoints:names.map(name=>join(tests,name)),bundle:true,platform:'node',format:'cjs',outExtension:{'.js':'.cjs'},outdir:output,logLevel:'warning'});
 const files=readdirSync(output).filter(name=>name.endsWith('.test.cjs')).sort().map(name=>join(output,name));
 if(files.length!==names.length)throw new Error('阅读图片测试打包数量不匹配');
 const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
}finally{rmSync(output,{recursive:true,force:true});}
