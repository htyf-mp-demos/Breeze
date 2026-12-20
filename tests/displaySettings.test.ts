import {test} from 'node:test';
import assert from 'node:assert/strict';
import {constrainedReaderWidth,defaultDisplaySettings,isDarkTheme,readAppThemeMode,readDisplaySettings,readerBackground,readerFilterOpacity,saveAppThemeMode,saveDisplaySettings} from '../src/reader/displaySettings';
test('主题选择持久化并驱动自动背景与深色滤镜',()=>{
  const values=new Map<string,string>(),storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
  assert.equal(readAppThemeMode(storage),'system');
  saveAppThemeMode(storage,'dark');let dark=isDarkTheme(readAppThemeMode(storage),'light');
  assert.equal(readerBackground('auto',dark),'#000000');assert.equal(readerFilterOpacity(defaultDisplaySettings,dark),0.5);
  saveAppThemeMode(storage,'light');dark=isDarkTheme(readAppThemeMode(storage),'dark');
  assert.equal(readerBackground('auto',dark),'#ffffff');assert.equal(readerFilterOpacity(defaultDisplaySettings,dark),0);
  saveAppThemeMode(storage,'system');assert.equal(isDarkTheme(readAppThemeMode(storage),'dark'),true);assert.equal(isDarkTheme(readAppThemeMode(storage),'light'),false);
  values.set('appearance:themeMode:v1','invalid');assert.equal(readAppThemeMode(storage),'system');
});
test('阅读背景按设置和系统主题解析',()=>{
  assert.equal(readerBackground('auto',true),'#000000');assert.equal(readerBackground('auto',false),'#ffffff');assert.equal(readerBackground('grey',false),'#2d2d2d');assert.equal(readerBackground('white',true),'#ffffff');
});
test('边距是两侧各自占视口百分比，最多 30%',()=>{
  assert.equal(constrainedReaderWidth(1000,false,30),1000);assert.equal(constrainedReaderWidth(1000,true,10),800);assert.equal(constrainedReaderWidth(1000,true,40),400);
});
test('显示设置持久化，损坏或越界值安全恢复',()=>{
  const values=new Map<string,string>(),storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
  assert.deepEqual(readDisplaySettings(storage),defaultDisplaySettings);
  saveDisplaySettings(storage,{background:'grey',sidePadding:true,paddingPercent:20,filterEnabled:false,filterOpacityPercent:35,noAnimation:true,einkOptimization:true,einkDelayMs:250});assert.deepEqual(readDisplaySettings(storage),{background:'grey',sidePadding:true,paddingPercent:20,filterEnabled:false,filterOpacityPercent:35,noAnimation:true,einkOptimization:true,einkDelayMs:250});
  values.set('reader:displaySettings:v1',JSON.stringify({background:'bad',sidePadding:true,paddingPercent:50}));assert.deepEqual(readDisplaySettings(storage),{background:'auto',sidePadding:true,paddingPercent:30,filterEnabled:true,filterOpacityPercent:50,noAnimation:false,einkOptimization:false,einkDelayMs:120});
  values.set('reader:displaySettings:v1','{');assert.deepEqual(readDisplaySettings(storage),defaultDisplaySettings);
});


test('滤镜只在深色主题启用并按百分比叠加',()=>{
  assert.equal(readerFilterOpacity(defaultDisplaySettings,true),0.5);
  assert.equal(readerFilterOpacity(defaultDisplaySettings,false),0);
  assert.equal(readerFilterOpacity({...defaultDisplaySettings,filterEnabled:false},true),0);
  assert.equal(readerFilterOpacity({...defaultDisplaySettings,filterOpacityPercent:120},true),1);
});

test('墨水屏延迟限于源端范围，坏值回退',()=>{
 const values=new Map<string,string>(),storage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
 values.set('reader:displaySettings:v1',JSON.stringify({einkOptimization:true,einkDelayMs:900}));assert.equal(readDisplaySettings(storage).einkDelayMs,500);assert.equal(readDisplaySettings(storage).einkOptimization,true);
 values.set('reader:displaySettings:v1',JSON.stringify({einkDelayMs:0}));assert.equal(readDisplaySettings(storage).einkDelayMs,50);
});
