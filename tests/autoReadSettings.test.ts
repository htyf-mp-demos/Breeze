import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultAutoReadSettings,readAutoReadSettings,saveAutoReadSettings} from '../src/reader/autoReadSettings';
test('自动阅读设置可持久化，损坏值回退并限制范围',()=>{
 const map=new Map<string,string>(),storage={getString:(key:string)=>map.get(key),set:(key:string,value:string)=>{map.set(key,value);}};
 assert.deepEqual(readAutoReadSettings(storage),defaultAutoReadSettings);
 saveAutoReadSettings(storage,{enabled:true,columnMs:600,pageMs:2000,distancePercent:30,smooth:true,hidePause:true});
 assert.deepEqual(readAutoReadSettings(storage),{enabled:true,columnMs:600,pageMs:2000,distancePercent:30,smooth:true,hidePause:true});
 map.set('reader:autoSettings:v1',JSON.stringify({columnMs:1,pageMs:20000,distancePercent:500,smooth:true}));
 assert.deepEqual(readAutoReadSettings(storage),{enabled:false,columnMs:300,pageMs:10000,distancePercent:100,smooth:true,hidePause:false});
 map.set('reader:autoSettings:v1','{');assert.deepEqual(readAutoReadSettings(storage),defaultAutoReadSettings);
});
