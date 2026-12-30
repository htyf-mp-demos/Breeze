// 章节流、阅读位置和跨章控制的 Node 测试独立于 Jest。
const {buildSync}=require('esbuild');
const {mkdtempSync,readdirSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const {spawnSync}=require('node:child_process');
const tests=join(resolve(__dirname,'..'),'tests');
const names=['autoRead.test.ts','autoReadGate.test.ts','autoReadSettings.test.ts','chapterBoundary.test.ts','chapterCommitGate.test.ts','chapterPrefetch.test.ts','chapterPull.test.ts','chapterStream.test.ts','columnViewport.test.ts','columnRestoration.test.ts','columnTapOffset.test.ts','gesture.test.mjs','orientationController.test.ts','pageSliderInteraction.test.ts','readHistory.test.ts','readerHistorySampler.test.ts','readerEventGate.test.ts','readerLayout.test.ts','slots.test.mjs','tapCoordinator.test.ts','zoomGeometry.test.ts'];
const output=mkdtempSync(join(tmpdir(),'breeze-reader-stream-'));
try{
 buildSync({entryPoints:names.map(name=>join(tests,name)),bundle:true,platform:'node',format:'cjs',outExtension:{'.js':'.cjs'},outdir:output,logLevel:'warning'});
 const files=readdirSync(output).filter(name=>name.endsWith('.test.cjs')).sort().map(name=>join(output,name));
 if(files.length!==names.length)throw new Error('阅读章节流测试打包数量不匹配');
 const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
}finally{rmSync(output,{recursive:true,force:true});}
