import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearComicPreference,readComicPreference,readComicPreferenceSync,writeComicPreference} from '../src/reader/comicPreference';
import {defaultDisplaySettings} from '../src/reader/displaySettings';
import {defaultReaderInfoSettings} from '../src/reader/readerInfoSettings';
const memory=()=>{const values=new Map<string,string>();return {getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};};
test('本漫偏好记录更新时间和删除标记，旧记录不猜测更新时间',()=>{
 const store=memory(),key='reader:comicPreference:v1:["a","1"]';store.set(key,JSON.stringify({mode:'rtl'}));
 assert.equal(readComicPreferenceSync(store,'a','1'),null);assert.deepEqual(readComicPreference(store,'a','1'),{mode:'rtl'});
 writeComicPreference(store,'a','1',{double:true});let sync=readComicPreferenceSync(store,'a','1');
 assert.equal(sync?.deleted,false);assert.ok(sync?.updatedAt);assert.deepEqual(sync?.preference,{mode:'rtl',double:true});
 clearComicPreference(store,'a','1');sync=readComicPreferenceSync(store,'a','1');assert.equal(sync?.deleted,true);assert.deepEqual(sync?.preference,{});assert.deepEqual(readComicPreference(store,'a','1'),{});
 writeComicPreference(store,'a','1',{mode:'ltr'});sync=readComicPreferenceSync(store,'a','1');assert.equal(sync?.deleted,false);assert.deepEqual(sync?.preference,{mode:'ltr'});
});
test('按图源和漫画隔离稀疏设置，逐字段合并自动阅读',()=>{const store=memory();writeComicPreference(store,'a','1',{mode:'rtl',auto:{enabled:true,hidePause:true}});writeComicPreference(store,'a','1',{auto:{pageMs:5000}});writeComicPreference(store,'b','1',{double:true});assert.deepEqual(readComicPreference(store,'a','1'),{mode:'rtl',auto:{enabled:true,hidePause:true,pageMs:5000}});assert.deepEqual(readComicPreference(store,'b','1'),{double:true});assert.deepEqual(readComicPreference(store,'a','2'),{});clearComicPreference(store,'a','1');assert.deepEqual(readComicPreference(store,'a','1'),{});assert.deepEqual(readComicPreference(store,'b','1'),{double:true});});
test('损坏、未知字段和异常数值不会污染有效设置',()=>{const store=memory();store.set('reader:comicPreference:v1:["a","1"]',JSON.stringify({mode:'bad',double:'true',tapMode:'leftHand',auto:{enabled:false,pageMs:99999,columnMs:-8,distancePercent:'50',smooth:true},unknown:1}));assert.deepEqual(readComicPreference(store,'a','1'),{tapMode:'leftHand',auto:{enabled:false,smooth:true,columnMs:300,pageMs:10000}});store.set('reader:comicPreference:v1:["a","1"]','{');assert.deepEqual(readComicPreference(store,'a','1'),{});});
test('本漫显示设置稀疏合并，未覆盖字段跟随新的全局值',()=>{
 const store=memory();writeComicPreference(store,'a','1',{display:{background:'black',sidePadding:true}});writeComicPreference(store,'a','1',{display:{paddingPercent:18,noAnimation:true}});
 const override=readComicPreference(store,'a','1').display;assert.deepEqual(override,{background:'black',sidePadding:true,noAnimation:true,paddingPercent:18});
 const effective={...defaultDisplaySettings,filterOpacityPercent:70,...override};assert.equal(effective.background,'black');assert.equal(effective.paddingPercent,18);assert.equal(effective.filterOpacityPercent,70);
 assert.deepEqual(readComicPreference(store,'a','2'),{});clearComicPreference(store,'a','1');assert.deepEqual(readComicPreference(store,'a','1'),{});
});
test('无效显示覆盖被过滤，百分比限定在源设置范围',()=>{
 const store=memory();store.set('reader:comicPreference:v1:["a","1"]',JSON.stringify({display:{background:'invalid',sidePadding:'yes',filterEnabled:false,noAnimation:true,paddingPercent:999,filterOpacityPercent:-5}}));
 assert.deepEqual(readComicPreference(store,'a','1'),{display:{filterEnabled:false,noAnimation:true,paddingPercent:30,filterOpacityPercent:0}});
});
test('本漫手势和预加载覆盖可分别更新并保持其他字段跟随全局',()=>{
 const store=memory();writeComicPreference(store,'a','1',{tapInColumn:true,doubleTapMode:'menu',preload:{images:7}});writeComicPreference(store,'a','1',{preload:{chapters:2}});
 const value=readComicPreference(store,'a','1');assert.deepEqual(value,{tapInColumn:true,doubleTapMode:'menu',preload:{images:7,chapters:2}});
 assert.deepEqual({...{images:3,chapters:1},...value.preload},{images:7,chapters:2});assert.deepEqual(readComicPreference(store,'b','1'),{});
 clearComicPreference(store,'a','1');assert.deepEqual(readComicPreference(store,'a','1'),{});
});
test('本漫手势及预加载坏数据过滤并限制数值',()=>{
 const store=memory();store.set('reader:comicPreference:v1:["a","1"]',JSON.stringify({tapInColumn:'true',doubleTapMode:'invalid',preload:{images:200,chapters:-5}}));
 assert.deepEqual(readComicPreference(store,'a','1'),{preload:{images:10,chapters:1}});
});
test('本漫信息栏字段稀疏合并并继续跟随未覆盖的全局值',()=>{
 const store=memory();writeComicPreference(store,'a','1',{info:{showPage:false,vertical:'top'}});writeComicPreference(store,'a','1',{info:{fontSize:16}});
 const value=readComicPreference(store,'a','1');assert.deepEqual(value.info,{showPage:false,vertical:'top',fontSize:16});
 assert.deepEqual({...defaultReaderInfoSettings,showTime:false,...value.info},{...defaultReaderInfoSettings,showTime:false,showPage:false,vertical:'top',fontSize:16});
 assert.deepEqual(readComicPreference(store,'b','1'),{});clearComicPreference(store,'a','1');assert.deepEqual(readComicPreference(store,'a','1'),{});
});
test('本漫信息栏过滤错误字段并限制数值',()=>{
 const store=memory();store.set('reader:comicPreference:v1:["a","1"]',JSON.stringify({info:{showPage:'yes',showNetwork:false,vertical:'middle',horizontal:'center',edge:999,opacity:-3,fontSize:21}}));
 assert.deepEqual(readComicPreference(store,'a','1'),{info:{showNetwork:false,horizontal:'center',edge:48,opacity:20,fontSize:20}});
});
test('本漫状态栏和横屏双页开关支持显式关闭及跟随全局',()=>{
 const store=memory();writeComicPreference(store,'a','1',{showStatusBar:false,autoDoubleLandscape:true});
 const value=readComicPreference(store,'a','1');assert.equal(value.showStatusBar,false);assert.equal(value.autoDoubleLandscape,true);
 assert.equal(value.showStatusBar??true,false);assert.equal(readComicPreference(store,'a','2').showStatusBar??true,true);
 clearComicPreference(store,'a','1');assert.equal(readComicPreference(store,'a','1').autoDoubleLandscape??false,false);
});

test('电量信息可按漫画覆盖并跟随全局',()=>{
 const storage=memory();
 writeComicPreference(storage,'plugin','book',{info:{showBattery:true}});
 assert.equal(readComicPreference(storage,'plugin','book').info?.showBattery,true);
 assert.equal(readComicPreference(storage,'plugin','other').info?.showBattery,undefined);
 clearComicPreference(storage,'plugin','book');
 assert.equal(readComicPreference(storage,'plugin','book').info?.showBattery,undefined);
});

test('信息栏状态栏内位置按漫画覆盖',()=>{
 const storage=memory();writeComicPreference(storage,'plugin','book',{info:{topInStatusBar:true}});
 assert.equal(readComicPreference(storage,'plugin','book').info?.topInStatusBar,true);
 assert.equal(readComicPreference(storage,'plugin','other').info?.topInStatusBar,undefined);
 clearComicPreference(storage,'plugin','book');assert.equal(readComicPreference(storage,'plugin','book').info?.topInStatusBar,undefined);
});

test('墨水屏优化可按漫画覆盖并限制延迟范围',()=>{
 const storage=memory();writeComicPreference(storage,'plugin','book',{display:{einkOptimization:true,einkDelayMs:900}});
 assert.deepEqual(readComicPreference(storage,'plugin','book').display,{einkOptimization:true,einkDelayMs:500});
 assert.equal(readComicPreference(storage,'plugin','other').display?.einkOptimization,undefined);
 clearComicPreference(storage,'plugin','book');assert.equal(readComicPreference(storage,'plugin','book').display,undefined);
});

test('章节衔接卡片按来源和漫画记忆，清除后跟随全局',()=>{
 const store=memory();
 writeComicPreference(store,'a','1',{showChapterTransitionCard:false});
 writeComicPreference(store,'a','1',{double:true});
 assert.equal(readComicPreference(store,'a','1').showChapterTransitionCard,false);
 assert.equal(readComicPreference(store,'b','1').showChapterTransitionCard,undefined);
 clearComicPreference(store,'a','1');
 assert.equal(readComicPreference(store,'a','1').showChapterTransitionCard,undefined);
});
