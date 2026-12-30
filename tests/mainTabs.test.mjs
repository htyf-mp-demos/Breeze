import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startupTab,
  visibleTabs,
  setTabVisible,
  setStartupTab,
} from '../src/settings/mainTabs.ts';
test('隐藏首页和云收藏不会改变启动页的规范序号', () => {
  const map = new Map(),
    storage = { getString: k => map.get(k), set: (k, v) => map.set(k, v) };
  assert.equal(startupTab(storage), 'home');
  setTabVisible(storage, 'home', false);
  assert.equal(startupTab(storage), 'cloud');
  setTabVisible(storage, 'cloud', false);
  assert.equal(startupTab(storage), 'shelf');
  assert.deepEqual(visibleTabs(storage), ['shelf', 'discover', 'more']);
  setStartupTab(storage, 'discover');
  setTabVisible(storage, 'home', true);
  assert.equal(startupTab(storage), 'discover');
  setTabVisible(storage, 'cloud', true);
  setStartupTab(storage, 'cloud');
  setTabVisible(storage, 'cloud', false);
  assert.equal(startupTab(storage), 'home');
  setTabVisible(storage, 'cloud', true);
  assert.equal(startupTab(storage), 'cloud');
});
