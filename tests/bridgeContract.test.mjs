import {resolve} from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {BridgeTasks} from '../src/plugin/bridgeTasks.ts';

test('源 62_bridge.js 能通过任务池等待异步路由并传播错误', async () => {
  const pool = new BridgeTasks(new Map([
    ['echo', async args => ({value: args[0]})],
    ['broken', async () => {throw Error('source failure');}],
  ]));
  const context = vm.createContext({
    __web: {}, setTimeout,
    __host_call_start: (name, args) => pool.start(name, args),
    __host_call_try_take: id => pool.tryTake(id),
    __host_call_drop: id => pool.drop(id),
  });
  const source = await readFile(resolve(process.env.BREEZE_SOURCE || '.', 'rust/rquickjs_playground/js/62_bridge.js'), 'utf8');
  vm.runInContext(source, context);
  const result = await context.__web.bridge.call('echo', '测试');
  assert.equal(result.value, '测试');
  await assert.rejects(context.__web.bridge.call('broken'), /source failure/);
  pool.dispose();
});

test('源 bridge 调用插件配置路由保持 Dart 返回的 JSON 字符串', async () => {
  const {createPluginConfigRoutes} = await import('../src/plugin/configRoutes.ts');
  const values = new Map();
  const storage = {getString: key => values.get(key), set: (key, value) => values.set(key, value)};
  const pool = new BridgeTasks(createPluginConfigRoutes(storage, 'source-id'));
  const context = vm.createContext({
    __web: {}, setTimeout,
    __host_call_start: (name, args) => pool.start(name, args),
    __host_call_try_take: id => pool.tryTake(id),
    __host_call_drop: id => pool.drop(id),
  });
  const source = await readFile(resolve(process.env.BREEZE_SOURCE || '.', 'rust/rquickjs_playground/js/62_bridge.js'), 'utf8');
  vm.runInContext(source, context);
  assert.equal(await context.__web.bridge.call('save_plugin_config', 'token', '"abc"'), '{"ok":true}');
  assert.deepEqual(JSON.parse(await context.__web.bridge.call('load_plugin_config', 'token', '""')), {ok: true, value: 'abc'});
  pool.dispose();
});
