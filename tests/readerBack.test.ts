import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shouldHandleReaderBack} from '../src/reader/readerBack';

test('Android 返回键在等待图源切换时由小程序处理，根搜索页交给宿主',()=>{
  assert.equal(shouldHandleReaderBack('search',null,false),false);
  assert.equal(shouldHandleReaderBack('search',null,false,true),true);
  assert.equal(shouldHandleReaderBack('search',null,true),true);
  assert.equal(shouldHandleReaderBack('search','offlineDetail',false),true);
  assert.equal(shouldHandleReaderBack('offlineDetail',null,false),true);
  assert.equal(shouldHandleReaderBack('reader',null,false),true);
});
