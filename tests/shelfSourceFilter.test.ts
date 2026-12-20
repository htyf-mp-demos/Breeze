import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reconcileShelfSources} from '../src/reader/shelfSourceFilter';
test('保留已选可用图源、移除停用图源并自动选择新增图源',()=>{
 assert.deepEqual([...reconcileShelfSources(new Set(['a','b']),['a','b','c'],['a','c','d'])],['a','d']);
 assert.deepEqual([...reconcileShelfSources(new Set(['b']),['a','b'],['a'])],['a']);
 assert.deepEqual([...reconcileShelfSources(new Set(['a']),['a'],[])],[]);
});
