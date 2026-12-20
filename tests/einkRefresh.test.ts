import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultEinkSettings,einkStages,EinkTurnCounter,isEinkDevice,readEinkSettings,saveEinkSettings} from '../src/reader/einkRefresh';

test('刷新顺序和配置默认值、越界回退',()=>{
 assert.deepEqual(einkStages('none'),[]);assert.deepEqual(einkStages('whiteFlash'),['white']);assert.deepEqual(einkStages('fullFlash'),['white','black','white']);
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 assert.deepEqual(readEinkSettings(storage),defaultEinkSettings);
 saveEinkSettings(storage,{...defaultEinkSettings,enabled:true,refreshMode:'whiteFlash',autoRefreshTurns:60,showRefreshButton:false});
 assert.deepEqual(readEinkSettings(storage),{...defaultEinkSettings,enabled:true,refreshMode:'whiteFlash',autoRefreshTurns:50,showRefreshButton:false});
});
test('初始槽位不计数，滚动和重复槽位不计数，达到阈值及手动清零',()=>{
 const counter=new EinkTurnCounter(),settings={...defaultEinkSettings,enabled:true,autoRefreshTurns:2};
 assert.equal(counter.observe('a',false,settings),false);assert.equal(counter.observe('a',false,settings),false);
 assert.equal(counter.observe('b',true,settings),false);assert.equal(counter.observe('c',false,settings),false);assert.equal(counter.observe('d',false,settings),true);
 assert.equal(counter.observe('e',false,settings),false);counter.resetCount();assert.equal(counter.observe('f',false,settings),false);assert.equal(counter.observe('g',false,settings),true);
 counter.reset();assert.equal(counter.observe('h',false,settings),false);
});
test('模式关闭或禁用自动刷新不计数',()=>{
 const counter=new EinkTurnCounter(),settings={...defaultEinkSettings,enabled:true,autoRefreshTurns:1};
 counter.observe('a',false,settings);assert.equal(counter.observe('b',false,{...settings,refreshMode:'none'}),false);
 assert.equal(counter.observe('c',false,{...settings,autoRefreshTurns:0}),false);assert.equal(counter.observe('d',false,{...settings,enabled:false}),false);
 assert.equal(counter.observe('e',false,settings),true);
});

test('仅 Android 按源端厂商型号关键字识别墨水屏',()=>{
 assert.equal(isEinkDevice('android',['ONYX','BOOX','Tab']),true);
 assert.equal(isEinkDevice('android',['Generic','normal']),false);
 assert.equal(isEinkDevice('ios',['ONYX BOOX']),false);
});
test('已有墨水屏设置视为已处理，避免覆盖用户选择',()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 assert.equal(readEinkSettings(storage).detectionHandled,false);
 data.set('reader:einkSettings:v1',JSON.stringify({enabled:false}));assert.equal(readEinkSettings(storage).detectionHandled,true);
 data.set('reader:einkSettings:v1',JSON.stringify({enabled:true,noScrollBounce:false}));assert.equal(readEinkSettings(storage).noScrollBounce,false);
});
test('旧设置默认关闭图片加载转圈，修改后持久化',()=>{
 const data=new Map<string,string>(),storage={getString:(key:string)=>data.get(key),set:(key:string,value:string)=>{data.set(key,value);}};
 data.set('reader:einkSettings:v1',JSON.stringify({enabled:true}));
 const old=readEinkSettings(storage);assert.equal(old.noLoadingSpinner,true);
 saveEinkSettings(storage,{...old,noLoadingSpinner:false});assert.equal(readEinkSettings(storage).noLoadingSpinner,false);
});
