const esbuild=require('esbuild');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),mock=path.join(__dirname,'fixtures/offline-ports/mock.ts');
const mocked=new Set(['../storage/storage','../storage/htyfAssetFiles','./htyfAssetStore','./htyfAssetPaths']);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'breeze-cancel-integration-'));
(async()=>{try{
  const outfile=path.join(temp,'integration.test.cjs');
  await esbuild.build({entryPoints:[path.join(__dirname,'downloadCancelIntegration.test.ts')],bundle:true,platform:'node',format:'cjs',outfile,absWorkingDir:root,logLevel:'silent',plugins:[{name:'offline-test-ports',setup(build){build.onResolve({filter:/.*/},args=>path.basename(args.importer)==='htyfOfflineLibrary.ts'&&mocked.has(args.path)?{path:mock}:undefined);}}]});
  const result=spawnSync(process.execPath,['--test',outfile],{stdio:'inherit'});process.exitCode=result.status??1;
}finally{fs.rmSync(temp,{recursive:true,force:true});}})().catch(error=>{console.error(error);process.exitCode=1;});
