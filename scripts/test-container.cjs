// Run against a trusted local build. Example: node scripts/test-container.cjs dist/dist.dgz
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { resolve } = require('node:path');
const vm = require('node:vm');

async function check(file) {
  const windows = process.platform === 'win32';
  const read = name =>
    execFileSync(windows ? 'tar.exe' : 'unzip', [windows ? '-xOf' : '-p', resolve(file), name], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
  const { appid, version } = JSON.parse(read('app.json'));
  assert.equal(appid, require('../app.json').htyf.appid);
  const id = appid + '_v' + version.replaceAll('.', '_');
  const fatal = [];
  const context = {
    __DEV__: false,
    console,
    performance,
    URL,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    ErrorUtils: { reportFatalError: error => fatal.push(error) },
  };
  context.global = context.self = context.window = context;
  const filename = id + '.bundle';
  vm.runInNewContext(read(filename), context, { filename, timeout: 10000 });
  // Re.Pack reports nested require failures before container.init can run.
  if (fatal.length) throw fatal[0];
  await context[id].init({});
  assert.equal(typeof (await context[id].get('App')), 'function');
  if (fatal.length) throw fatal[0];
  console.log(file, version, 'init + get(App) OK');
}

(async () => {
  const files = process.argv.slice(2);
  for (const file of files.length ? files : ['dist/dist.dgz'])
    await check(file);
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
