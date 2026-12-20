import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPluginConfigRoutes} from '../src/plugin/configRoutes.ts';

function memory() {
  const values = new Map();
  return {values, getString: key => values.get(key), set: (key, value) => values.set(key, value)};
}
function invoke(routes, name, ...args) {return routes.get(name)(args, new AbortController().signal);}
function load(routes, key, fallback = 'null') {return JSON.parse(invoke(routes, 'load_plugin_config', key, fallback)).value;}

test('按插件隔离并保留 JSON 类型、原始字符串、空键和空值回退', () => {
  const store = memory();
  const one = createPluginConfigRoutes(store, 'one');
  const two = createPluginConfigRoutes(store, 'two');
  assert.equal(invoke(one, 'save_plugin_config', 'num', '42'), '{"ok":true}');
  invoke(one, 'save_plugin_config', 'text', 'plain');
  invoke(one, 'save_plugin_config', 'nil', 'null');
  invoke(one, 'save_plugin_config', '', 'discarded');
  assert.equal(load(one, 'num'), 42);
  assert.equal(load(one, 'text'), 'plain');
  assert.equal(load(one, 'nil', '"fallback"'), 'fallback');
  assert.deepEqual(load(one, ''), {num: 42, text: 'plain', nil: null});
  assert.equal(load(two, 'num', '7'), 7);
});

test('损坏配置回退空对象并能再次写入，特殊键不会改变原型', () => {
  const store = memory();
  store.set('plugin-config:x', '{bad');
  const routes = createPluginConfigRoutes(store, 'x');
  assert.deepEqual(load(routes, ''), {});
  invoke(routes, 'save_plugin_config', '__proto__', '{"safe":true}');
  assert.deepEqual(load(routes, '__proto__'), {safe: true});
  assert.equal({}.safe, undefined);
});
