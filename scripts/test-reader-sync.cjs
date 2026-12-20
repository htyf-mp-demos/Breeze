// 同步原型测试使用 Node test runner；先打包 TypeScript 及无扩展名导入。
const {buildSync}=require('esbuild');
const {mkdtempSync,readdirSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const {spawnSync}=require('node:child_process');
const root=resolve(__dirname,'..'),tests=join(root,'tests');
const pattern=/(sync|webdav|s3|comicpayload|remotecomic|publishcomic|preference|planlocalcomic|plancomicrecord|materializereaderpayload).*\.test\.ts$/i;
const entries=readdirSync(tests).filter(name=>pattern.test(name)).sort().map(name=>join(tests,name));
if(!entries.length)throw new Error('未找到阅读同步测试');
const output=mkdtempSync(join(tmpdir(),'breeze-reader-sync-'));
try {
 buildSync({entryPoints:entries,bundle:true,platform:'node',format:'cjs',outExtension:{'.js':'.cjs'},outdir:output,logLevel:'warning'});
 const files=readdirSync(output).filter(name=>name.endsWith('.test.cjs')).sort().map(name=>join(output,name));
 const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
} finally {rmSync(output,{recursive:true,force:true});}
