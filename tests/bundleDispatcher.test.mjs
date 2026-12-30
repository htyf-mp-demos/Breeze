import {resolve} from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {BridgeTasks} from '../src/plugin/bridgeTasks.ts';
import {BridgeBindings} from '../src/plugin/bridgeBindings.ts';
import {BundleDispatcher} from '../src/plugin/bundleDispatcher.ts';

function setup() {
  const context = vm.createContext({});
  const port = {
    registerHostCallback(_, callback) { context.__nativeCall = callback; },
    evalCode(_, code, filename) { return vm.runInContext(code, context, {filename}); },
    executePendingJobs() { return false; },
  };
  const dispatcher = new BundleDispatcher(port, 'test');
  const binding = new BridgeBindings(port, 'test', new BridgeTasks(new Map()), error => {throw error;}, (action, args) => dispatcher.handleAction(action, args));
  binding.install(); dispatcher.install();
  return {dispatcher, binding};
}

test('源示例 CommonJS 包的默认导出可加载、查询和传播异常', async () => {
  const {dispatcher, binding} = setup();
  const source = await readFile(resolve(process.env.BREEZE_SOURCE || '.', 'rust/rquickjs_playground/tests/fixtures/breeze-plugin-example.bundle.cjs'), 'utf8');
  dispatcher.load('example', source);
  assert.equal((await dispatcher.invoke('example', 'getInfo', [{}])).name, 'Example Plugin');
  assert.equal((await dispatcher.invoke('example', 'searchComic', [{keyword: 'hello'}])).items[0].title, '示例漫画：hello');
  await assert.rejects(dispatcher.invoke('example', 'getComicDetail', [{}]), /test/);
  dispatcher.dispose(); binding.dispose();
});

test('嵌套方法保留 this，拒绝危险路径，失败加载不替换旧包', async () => {
  const {dispatcher, binding} = setup();
  dispatcher.load('x', 'module.exports = {nested: {value: 4, get() { return this.value; }}}');
  assert.throws(() => dispatcher.load('x', 'throw new Error("bad bundle")'), /bad bundle/);
  assert.equal(await dispatcher.invoke('x', 'nested.get', []), 4);
  await assert.rejects(dispatcher.invoke('x', 'nested.constructor', []), /unsafe path/);
  await assert.rejects(dispatcher.invoke('x', 'missing', []), /target is not function/);
  dispatcher.dispose(); binding.dispose();
});

test('关闭时拒绝等待中的调用，迟到的结果被忽略', async () => {
  const {dispatcher, binding} = setup();
  dispatcher.load('x', 'module.exports = {wait: () => new Promise(() => {})}');
  const pending = dispatcher.invoke('x', 'wait', []);
  dispatcher.dispose();
  await assert.rejects(pending, /disposed/);
  assert.equal(dispatcher.handleAction('bundle.complete', [1, true, 'late']), true);
  binding.dispose();
});
