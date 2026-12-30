import test from 'node:test';
import assert from 'node:assert/strict';
import {localComicEntry} from '../src/reader/localComicEntry.ts';

test('本地漫画入口只读下载记录，缺失时不调用图源', () => {
  const item = {source: ' zephyr_local_comic ', comicId: '42'};
  const record = {title: '本地'};
  assert.deepEqual(localComicEntry(item, (source, id) => {
    assert.equal(source, 'zephyr_local_comic');
    assert.equal(id, '42');
    return record;
  }), {kind: 'offline', record});
  assert.equal(localComicEntry(item, () => null).kind, 'missing');
  assert.equal(localComicEntry({...item,source:'remote'}, () => assert.fail()).kind, 'plugin');
});
