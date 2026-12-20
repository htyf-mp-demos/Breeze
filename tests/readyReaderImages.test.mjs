import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReadyReaderImages} from '../src/reader/readyReaderImages.ts';

test('只有已加载且仍显示的同一页可以预览，重复挂载独立清理',()=>{
  const ready=new ReadyReaderImages();const a={},b={};
  assert.equal(ready.get(a),undefined);
  const removeA=ready.add(a,'file://a');const removeB=ready.add(a,'file://a');
  assert.equal(ready.get(a),'file://a');assert.equal(ready.get(b),undefined);
  removeA();assert.equal(ready.get(a),'file://a');
  removeB();assert.equal(ready.get(a),undefined);
  const removeNew=ready.add(a,'file://new');removeA();assert.equal(ready.get(a),'file://new');removeNew();
});
