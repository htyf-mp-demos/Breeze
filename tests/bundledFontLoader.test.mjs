import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createBundledFontLoader} from '../src/reader/bundledFontLoader.ts';

async function fixture(t, overrides = {}) {
  const cache = await mkdtemp(join(tmpdir(), 'breeze-font-'));
  t.after(() => rm(cache, {recursive: true, force: true}));
  const loaded = [];
  const load = createBundledFontLoader({
    cacheDirectory: () => cache,
    resolveAssetUri: source => source.uri,
    mkdir: path => mkdir(path, {recursive: true}),
    writeBase64: (path, data) => writeFile(path, Buffer.from(data, 'base64')),
    loadFont: async (family, uri) => {
      assert.ok(uri.startsWith('file://'), '内嵌字体不能进入 ExpoAsset 的 URL 下载器');
      loaded.push({family, bytes: await readFile(new URL(uri))});
    },
    ...overrides,
  });
  return {load, loaded, cache};
}

for (const name of ['Pacifico-Regular', 'JetBrainsMonoNL-Regular']) {
  test(`${name} 内嵌资源还原为完整字体文件后再注册`, async t => {
    const bytes = await readFile(new URL(`../src/assets/${name}.ttf`, import.meta.url));
    const uri = `data:font/ttf;base64,${bytes.toString('base64')}`;
    const {load, loaded} = await fixture(t);
    await load('BreezeTestFont', {uri});
    assert.deepEqual(loaded, [{family: 'BreezeTestFont', bytes}]);
  });
}

test('数字资源 ID、并发调用与重复挂载只注册一次', async t => {
  const uri = 'data:application/octet-stream;base64,AAEAAA==';
  const {load, loaded} = await fixture(t, {resolveAssetUri: id => {assert.equal(id, 17); return uri;}});
  await Promise.all([load('BreezeMono', 17), load('BreezeMono', 17)]);
  await load('BreezeMono', 17);
  assert.equal(loaded.length, 1);
});

test('写入失败可由调用方捕获并重试，失败前不进入 Expo', async t => {
  let attempts = 0;
  const {load, loaded} = await fixture(t, {writeBase64: async (path, data) => {
    if (++attempts === 1) throw new Error('disk full');
    await writeFile(path, Buffer.from(data, 'base64'));
  }});
  await assert.rejects(load('BreezeMono', 'data:font/ttf;base64,AAEAAA=='), /disk full/);
  assert.equal(loaded.length, 0);
  await load('BreezeMono', 'data:font/ttf;base64,AAEAAA==');
  assert.equal(loaded.length, 1);
});

test('本地/远程 URI 保留 Expo 原有语义', async t => {
  const calls = [];
  const {load} = await fixture(t, {loadFont: async (...args) => {calls.push(args);}});
  await load('Local', 'file:///cache/font.ttf');
  await load('Remote', {uri: 'https://example.com/font.ttf'});
  assert.deepEqual(calls, [['Local', 'file:///cache/font.ttf'], ['Remote', 'https://example.com/font.ttf']]);
});

test('无效内嵌字体不交给原生下载器', async t => {
  const {load, loaded} = await fixture(t);
  await assert.rejects(load('BreezeMono', 'data:font/ttf;base64,broken!'), /格式无效/);
  assert.equal(loaded.length, 0);
});
