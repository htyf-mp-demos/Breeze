// 离线阅读相关的 Node 测试独立于 Jest；打包后运行以支持 TypeScript 导入。
const {buildSync}=require('esbuild');
const {mkdtempSync,readdirSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const {spawnSync}=require('node:child_process');
const tests=join(resolve(__dirname,'..'),'tests');
const names=['assetFilesNative.test.mjs','offlineHistoryMetadata.test.ts','offlineLibrary.test.ts','offlineSnapshot.test.mjs','readDownloadImage.test.ts'];
const output=mkdtempSync(join(tmpdir(),'breeze-reader-offline-'));
try{
 buildSync({entryPoints:names.map(name=>join(tests,name)),bundle:true,platform:'node',format:'cjs',outExtension:{'.js':'.cjs'},outdir:output,logLevel:'warning'});
 const files=readdirSync(output).filter(name=>name.endsWith('.test.cjs')).sort().map(name=>join(output,name));
 if(files.length!==names.length)throw new Error('离线阅读测试打包数量不匹配');
 const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
}finally{rmSync(output,{recursive:true,force:true});}
