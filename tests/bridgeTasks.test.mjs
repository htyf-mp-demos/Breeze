import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BridgeTasks} from '../src/plugin/bridgeTasks.ts';
const tick = () => new Promise(resolve => setImmediate(resolve));
const read = JSON.parse;
test('异步路由可并发，结果只取一次，拒绝未知路由', async () => {
  let finish;
  const pool = new BridgeTasks(new Map([
    ['slow', () => new Promise(resolve => {finish = resolve;})],
    ['fast', args => args[0]],
  ]));
  const a = read(pool.start('slow', '[]')).data.id;
  const b = read(pool.start('fast', '[42]')).data.id;
  assert.deepEqual(read(pool.tryTake(a)), {ok: true, done: false});
  await tick();
  assert.deepEqual(read(read(pool.tryTake(b)).result), {ok: true, data: 42});
  assert.equal(read(pool.tryTake(b)).ok, false);
  finish('完成'); await tick();
  assert.equal(read(read(pool.tryTake(a)).result).data, '完成');
  assert.equal(read(pool.start('missing', '[]')).errorInfo.code, 'BRIDGE_ROUTE_DENIED');
});
test('失败、参数错误及容量上限返回协议错误', async () => {
  const pool = new BridgeTasks(new Map([['fail', () => {throw Error('失败');}]]), 1);
  assert.equal(read(pool.start('fail', '{}')).ok, false);
  const id = read(pool.start('fail', '[]')).data.id;
  assert.equal(read(pool.start('fail', '[]')).errorInfo.code, 'BRIDGE_PENDING_FULL');
  await tick();
  assert.equal(read(read(pool.tryTake(id)).result).errorInfo.message, '失败');
});
test('丢弃和销毁中止任务，迟到结果不可复活', async () => {
  let finish, signal;
  const pool = new BridgeTasks(new Map([['wait', (_, s) => {signal = s; return new Promise(resolve => {finish = resolve;});}]]));
  const id = read(pool.start('wait', '[]')).data.id;
  await tick();
  assert.equal(read(pool.drop(id)).dropped, true);
  assert.equal(signal.aborted, true);
  finish('late'); await tick();
  assert.equal(read(pool.tryTake(id)).ok, false);
  const id2 = read(pool.start('wait', '[]')).data.id;
  await tick(); pool.dispose();
  assert.equal(signal.aborted, true);
  assert.equal(read(pool.tryTake(id2)).ok, false);
  assert.equal(read(pool.start('wait', '[]')).ok, false);
});
