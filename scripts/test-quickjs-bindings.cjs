// Optional engine check. Keep quickjs-emscripten outside the mobile dependency tree.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const vm = require('node:vm');
const { buildSync } = require('esbuild');

if (!process.argv[2] || !process.argv[3])
  throw Error('node scripts/test-quickjs-bindings.cjs <Breeze source> <QuickJS project>');
const source = resolve(process.argv[2], 'rust/rquickjs_playground/src/tests');
const external = createRequire(resolve(process.argv[3], 'package.json'));
const { getQuickJS } = external('quickjs-emscripten');

function runtime(name) {
  const output = buildSync({
    entryPoints: [resolve(__dirname, '../src/plugin', name + '.ts')],
    platform: 'node', bundle: true, format: 'cjs', write: false,
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', output.outputFiles[0].text)(
    mod, mod.exports, require,
  );
  return mod.exports;
}

function run(ctx, code) {
  const result = ctx.evalCode(code);
  const handle = result.error || result.value;
  try {
    const value = ctx.dump(handle);
    if (result.error) throw Error(JSON.stringify(value));
    return value;
  } finally {
    if (handle.alive) handle.dispose();
  }
}

async function verifyBackup(engine) {
  const {stageSources}=runtime('../storage/pluginBackup');
  const bootstrap=runtime('bundleDispatcher').BUNDLE_BOOTSTRAP;
  const script="module.exports={async getInfo(){return {uuid:'fixture',name:'Test'}},init(){throw Error('unexpected init')}}";
  const inspect=async bundle=>{
    const ctx=engine.newContext();
    try {
      run(ctx,bootstrap);
      run(ctx,"globalThis.__nativeCall=(key,json)=>{globalThis.response=JSON.parse(json)};"+
        "__breeze_bundle.load('test',"+JSON.stringify(bundle)+");"+
        "__breeze_bundle.invoke(1,'test','getInfo',[{}],false);");
      const jobs=ctx.runtime.executePendingJobs();
      if(jobs.error){jobs.error.dispose();throw Error('QuickJS inspection failed');}
      const [id,success,result]=run(ctx,'globalThis.response');
      assert.equal(id,1);
      assert.equal(success,true);
      return result;
    }finally{ctx.dispose();}
  };
  const make=uuid=>stageSources({pluginInfo:[{uuid,isEnabled:true,originScript:script}],pluginConfig:[]});
  await make('fixture').verify(inspect);
  await assert.rejects(make('different').verify(inspect),/UUID mismatch/);
  console.log('QuickJS backup script identities checked');
}

async function main() {
  const engine = await getQuickJS();
  await verifyBackup(engine);
  const xml = runtime('breezeXmlRuntime').BREEZE_XML;
  const regex = runtime('breezeRegexRuntime').BREEZE_REGEX;
  const parts = [
    runtime('bridgeBindings').BRIDGE_BOOTSTRAP, xml, regex,
    runtime('fflateRuntime.generated').FFLATE_RUNTIME,
    runtime('httpBridge').HTTP_BOOTSTRAP,
    ...runtime('sourcePolyfills.generated').SOURCE_POLYFILLS,
  ];
  const ctx = engine.newContext();
  try {
    for (const part of parts) run(ctx, part + '\n;void 0;');
    assert.deepEqual(run(ctx, `[new URL('https://example.test/a?x=1').searchParams.get('x'),
      typeof fetch, typeof BreezeRegex, typeof BreezeXml, typeof bridge, fronting.getHosts().ok]`),
      ['1', 'function', 'function', 'object', 'object', false]);
    console.log('QuickJS scripts loaded', parts.length);
  } finally {
    ctx.dispose();
  }
  for (const [name, binding] of [['regex', regex], ['xml', xml]]) {
    const rust = fs.readFileSync(resolve(source, name + '.rs'), 'utf8');
    const fixtures = Array.from(rust.matchAll(/r#"([\s\S]*?)"#/g), m => m[1])
      .filter(body => body.includes('Breeze'));
    assert.equal(fixtures.length, 6);
    for (const body of fixtures) {
      const expected = await vm.runInNewContext(binding + body, {}, { timeout: 3000 });
      assert.notEqual(expected, undefined);
      assert.notEqual(expected, false);
      const isolated = engine.newContext();
      try {
        run(isolated, binding);
        run(isolated, 'Promise.resolve((0,eval)(' + JSON.stringify(body) +
          ')).then(v=>globalThis.result=v,e=>globalThis.failure=String(e));void 0;');
        const jobs = isolated.runtime.executePendingJobs();
        if (jobs.error) {
          jobs.error.dispose();
          throw Error('QuickJS job failed');
        }
        assert.equal(run(isolated, 'globalThis.failure'), undefined);
        assert.deepEqual(run(isolated, 'globalThis.result'), expected);
      } finally {
        isolated.dispose();
      }
    }
    console.log(name, fixtures.length, 'results match Node');
  }
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
