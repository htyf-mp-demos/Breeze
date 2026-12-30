import {resolve} from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {BridgeTasks} from '../src/plugin/bridgeTasks.ts';
import {BridgeBindings} from '../src/plugin/bridgeBindings.ts';

function sandbox() {
  const context = vm.createContext({__web: {}});
  return {
    context,
    registerHostCallback(_, callback) { context.__nativeCall = callback; },
    evalCode(_, code, filename) { return vm.runInContext(code, context, {filename}); },
    executePendingJobs() { return false; },
  };
}

test('源 bridge 经宿主回调、异步任务和定时器返回结果', async () => {
  const port = sandbox();
  const tasks = new BridgeTasks(new Map([['echo', async args => args[0]]]));
  const errors = [];
  const binding = new BridgeBindings(port, 'plugin', tasks, error => errors.push(error));
  binding.install();
  const script = await readFile(resolve(process.env.BREEZE_SOURCE || '.', 'rust/rquickjs_playground/js/62_bridge.js'), 'utf8');
  port.evalCode('plugin', script, 'source-bridge.js');
  assert.equal(await port.context.__web.bridge.call('echo', '内容'), '内容');
  assert.deepEqual(errors, []);
  binding.dispose();
});

test('清除定时器和关闭上下文后不会执行回调', async () => {
  const port = sandbox();
  const binding = new BridgeBindings(port, 'plugin', new BridgeTasks(new Map()), error => {throw error;});
  binding.install();
  port.evalCode('plugin', 'globalThis.count = 0; const a = setTimeout(() => count++, 1); clearTimeout(a); setTimeout(() => count++, 1);', 'test.js');
  binding.dispose();
  await new Promise(resolve => setTimeout(resolve, 15));
  assert.equal(port.context.count, 0);
});
