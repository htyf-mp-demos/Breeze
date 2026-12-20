import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sourceLoadingPolicy} from '../src/reader/sourceLoadingPolicy';

test('图源加载不禁用本地书库，页面操作仍阻止重复进入',()=>{
  assert.deepEqual(sourceLoadingPolicy('search',false,true),{localDisabled:false,sourceDisabled:true,showLoading:true});
  assert.deepEqual(sourceLoadingPolicy('downloads',false,true),{localDisabled:false,sourceDisabled:true,showLoading:false});
  assert.deepEqual(sourceLoadingPolicy('downloads',true,true),{localDisabled:true,sourceDisabled:true,showLoading:true});
  assert.deepEqual(sourceLoadingPolicy('search',false,false),{localDisabled:false,sourceDisabled:false,showLoading:false});
  assert.deepEqual(sourceLoadingPolicy('search',false,true,true),{localDisabled:true,sourceDisabled:true,showLoading:true});
});
