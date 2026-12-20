import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultPreloadSettings,readPreloadSettings,savePreloadSettings} from '../src/reader/preloadSettings';
test('预加载数量可保存，异常值回退或按源端范围限制',()=>{
  const map=new Map<string,string>(),storage={getString:(key:string)=>map.get(key),set:(key:string,value:string)=>{map.set(key,value);}};
  assert.deepEqual(readPreloadSettings(storage),defaultPreloadSettings);
  savePreloadSettings(storage,{images:8,chapters:2});assert.deepEqual(readPreloadSettings(storage),{images:8,chapters:2});
  map.set('reader:preloadSettings:v1',JSON.stringify({images:100,chapters:0}));assert.deepEqual(readPreloadSettings(storage),{images:10,chapters:1});
  map.set('reader:preloadSettings:v1','{');assert.deepEqual(readPreloadSettings(storage),defaultPreloadSettings);
});
