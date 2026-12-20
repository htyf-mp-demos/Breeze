import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PluginCache} from '../src/plugin/cacheRoutes.ts';
const call = (routes, name, ...args) => routes.get(name)(args, new AbortController().signal);

test('缓存按插件隔离并返回独立 JSON 值', () => {
  const cache = new PluginCache();
  const a = cache.routes('a'), a2 = cache.routes('a'), b = cache.routes('b');
  assert.equal(call(a, 'cache.set', 'k', {n: 1}), true);
  const value = call(a2, 'cache.get', 'k'); value.n = 2;
  assert.equal(call(a, 'cache.get', 'k').n, 1);
  assert.equal(call(b, 'cache.get', 'k', 'missing'), 'missing');
  assert.equal(call(a2, 'cache.delete', 'k'), true);
});
test('超限不写入；过期项仅在周期回收时消失', () => {
  let now = 0;
  const cache = new PluginCache(() => now);
  const routes = cache.routes('a');
  assert.equal(call(routes, 'cache.set', 'big', '中'.repeat(200000)), false);
  assert.equal(call(routes, 'cache.get', 'big'), null);
  call(routes, 'cache.set', 'k', 1);
  now = 30 * 60 * 1000;
  assert.equal(call(routes, 'cache.get', 'k'), 1);
  assert.equal(cache.collectExpired(), 1);
  assert.equal(call(routes, 'cache.get', 'k'), null);
});

test('条件写和比较交换按 JSON 结构比较，过期但未回收的项仍存在', () => {
  let now = 0;
  const cache = new PluginCache(() => now);
  const routes = cache.routes('a');
  assert.equal(call(routes, 'cache.set_if_absent', 'k', {a: 1, b: [2]}), true);
  now = 31 * 60 * 1000;
  assert.equal(call(routes, 'cache.set_if_absent', 'k', 2), false);
  assert.equal(call(routes, 'cache.compare_and_set', 'k', {b: [2], a: 1}, 'new'), true);
  assert.equal(call(routes, 'cache.get.sync', 'k'), 'new');
  assert.equal(call(routes, 'cache.compare_and_set', 'missing', null, 2), false);
});
