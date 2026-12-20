import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sourcePreferenceToTarget,targetPreferenceToSource} from '../src/sync/readerPreferenceCodec';

test('源端稀疏阅读设置可映射并保留不支持字段',()=>{
  const source={readMode:2,doublePageMode:true,doublePageLeadingBlank:false,tapPageTurnMode:'leftHand',autoScrollPageIntervalMs:4000,readerBackgroundMode:'grey',pageInfoShowBattery:true,pageInfoHorizontalPosition:'center',reverseHorizontalPageTurn:true,volumeKeyPageTurn:false};
  const result=sourcePreferenceToTarget(source);
  assert.deepEqual(result.preference,{mode:'rtl',double:true,leadingBlank:false,tapMode:'leftHand',auto:{pageMs:4000},display:{background:'grey'},info:{showBattery:true,horizontal:'center'}});
  assert.deepEqual(result.unmapped,{reverseHorizontalPageTurn:true,volumeKeyPageTurn:false});
  assert.deepEqual(targetPreferenceToSource(result.preference,result.unmapped),source);
});
test('错误、超范围和目标无法无损表示的字段不会被静默丢弃',()=>{
  const source={readMode:7,preloadImageCount:99,readerBackgroundMode:'unknown',doubleTapZoom:true};
  const result=sourcePreferenceToTarget(source);assert.deepEqual(result.preference,{});assert.deepEqual(result.unmapped,source);
  assert.throws(()=>targetPreferenceToSource({doubleTapMode:'invalid' as 'zoom'}),/双击/);
  assert.throws(()=>targetPreferenceToSource({mode:'bad' as 'rtl'}),/无效/);
  assert.throws(()=>targetPreferenceToSource({display:{futureSetting:true}} as never),/无法映射/);
});
test('两个显式双击开关可无损往返，单个开关保留为未映射',()=>{
  for(const [zoom,menu,mode] of [[false,false,'off'],[true,false,'zoom'],[false,true,'menu']] as const){
    const source={doubleTapZoom:zoom,doubleTapOpenMenu:menu},mapped=sourcePreferenceToTarget(source);
    assert.deepEqual(mapped.preference,{doubleTapMode:mode});assert.deepEqual(mapped.unmapped,{});assert.deepEqual(targetPreferenceToSource(mapped.preference),source);
  }
  for(const source of [{doubleTapZoom:false},{doubleTapOpenMenu:true},{doubleTapZoom:true,doubleTapOpenMenu:true}]){
    const mapped=sourcePreferenceToTarget(source);assert.deepEqual(mapped.preference,{});assert.deepEqual(mapped.unmapped,source);
  }
});
test('已支持的稀疏字段逐项往返并保留显式 false 和零',()=>{
  const source={readMode:0,doublePageMode:false,doublePageLeadingBlank:true,doublePageSeamless:false,showStatusBar:false,autoDoublePageInLandscape:true,tapPageTurnMode:'fullScreen',tapPageTurnInWebtoon:false,autoScroll:true,autoScrollSmooth:false,autoScrollHidePauseButton:true,autoScrollColumnIntervalMs:1600,autoScrollPageIntervalMs:3000,autoScrollColumnDistancePercent:72,preloadImageCount:3,preloadChapterCount:1,readerBackgroundMode:'black',sidePaddingEnabled:false,sidePaddingPercent:0,readFilterEnabled:true,readFilterOpacityPercent:0,noAnimation:true,einkOptimization:false,einkDelayMs:120,pageInfoShowPage:true,pageInfoShowNetwork:false,pageInfoShowBattery:true,pageInfoShowTime:false,pageInfoVerticalPosition:'top',pageInfoTopInStatusBar:true,pageInfoHorizontalPosition:'right',pageInfoEdgePadding:0,pageInfoOpacityPercent:82,pageInfoFontSize:12};
  const converted=sourcePreferenceToTarget(source);assert.deepEqual(converted.unmapped,{});assert.deepEqual(targetPreferenceToSource(converted.preference),source);
});
test('本漫异形屏适配覆盖可保留显式真假并往返源格式',()=>{
  for(const value of [true,false]){
    const source={comicReadTopContainer:value},mapped=sourcePreferenceToTarget(source);
    assert.deepEqual(mapped.preference,{notchAdaptation:value});assert.deepEqual(mapped.unmapped,{});assert.deepEqual(targetPreferenceToSource(mapped.preference),source);
  }
});

test('章节衔接卡片显式关闭往返保留，非法值不覆盖默认设置',()=>{
 const patch={showChapterTransitionCard:false};
 const result=sourcePreferenceToTarget(patch);
 assert.deepEqual(result,{preference:patch,unmapped:{}});
 assert.deepEqual(targetPreferenceToSource(result.preference),patch);
 assert.deepEqual(sourcePreferenceToTarget({showChapterTransitionCard:'false'}).preference,{});
});
