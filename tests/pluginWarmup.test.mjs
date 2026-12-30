import test from 'node:test';
import assert from 'node:assert/strict';
import { PluginWarmup } from '../src/plugin/pluginWarmup.ts';

const source = id => ({ id, bundle: id, enabled: true });
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

test('启用图源并行预热，当前源和停用源不重复启动，单源失败隔离', async () => {
  const opened = [],
    failed = [],
    closed = [];
  let release;
  const wait = new Promise(resolve => {
    release = resolve;
  });
  const pool = new PluginWarmup(
    async id => {
      opened.push(id);
      if (id === 'slow') await wait;
      if (id === 'bad') throw Error('offline');
      return {
        dispose() {
          closed.push(id);
        },
      };
    },
    id => failed.push(id),
  );
  const items = [
    ...['main', 'slow', 'bad', 'fast'].map(source),
    { ...source('off'), enabled: false },
  ];
  pool.sync(items, 'main');
  pool.sync(items, 'main');
  await tick();
  assert.deepEqual(opened, ['slow', 'bad', 'fast']);
  assert.deepEqual(failed, ['bad']);
  const signal = new AbortController().signal;
  const fast = await pool.take('fast', 'fast', signal);
  assert.ok(fast);
  assert.equal(pool.take('fast', 'fast', signal), undefined);
  release();
  pool.dispose();
  await tick();
  assert.deepEqual(closed, ['slow']);
  fast.dispose();
  assert.deepEqual(closed, ['slow', 'fast']);
});

test('换包释放旧实例，停用取消初始化，接管后由前台取消', async () => {
  const closed = [],
    signals = [];
  const pool = new PluginWarmup(
    async (_, bundle, signal) => {
      signals.push(signal);
      return {
        dispose() {
          closed.push(bundle);
        },
      };
    },
    () => assert.fail(),
  );
  pool.sync([source('a'), source('b')], '');
  await tick();
  pool.sync([{ ...source('a'), bundle: 'v2' }], '');
  await tick();
  assert.deepEqual(closed, ['a', 'b']);
  assert.equal(signals[1].aborted, true);
  const owner = new AbortController();
  const task = pool.take('a', 'v2', owner.signal);
  owner.abort();
  assert.equal(signals[2].aborted, true);
  pool.dispose();
  (await task)?.dispose();
  assert.deepEqual(closed, ['a', 'b', 'v2']);
});
