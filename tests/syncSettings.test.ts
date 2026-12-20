import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultSyncSettings,readSyncSettings,saveSyncSettings,syncDestination} from '../src/sync/syncSettings';

test('同步设置保存两种服务，切换并重启后保留配置',()=>{
 const data=new Map<string,string>(),store={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);},getAllKeys:()=>[...data.keys()]};
 const initial=defaultSyncSettings();initial.type='webdav';initial.webdav={url:'https://example.com/dav',username:'alice',password:'secret'};initial.s3.endpoint='other.example.com';
 saveSyncSettings(store,initial);const restored=readSyncSettings(store);assert.deepEqual(restored,initial);restored.type='s3';assert.equal(restored.s3.endpoint,'other.example.com');
});
test('S3 端口必须是整数，空端口交给默认值',()=>{
 const settings=defaultSyncSettings();settings.type='s3';settings.s3.port='';assert.equal(syncDestination(settings).type,'s3');
 settings.s3.port='-1';assert.throws(()=>syncDestination(settings),/端口无效/);
 settings.s3.port='12.5';assert.throws(()=>syncDestination(settings),/端口无效/);
});
