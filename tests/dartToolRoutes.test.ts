import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDartToolRoutes} from '../src/plugin/dartToolRoutes';
const signal=new AbortController().signal;
test('向图源返回 JSON 编码的源应用版本和地区时区信息',async()=>{
 const routes=createDartToolRoutes({appVersion:'3.0.37',locales:()=>[{languageTag:'fr-FR',languageCode:'fr'},{languageTag:'zh-Hant-TW',languageCode:'zh'}],timeZone:()=> 'Asia/Taipei',offsetMinutes:()=>480});
 assert.equal(await routes.get('dart.getAppVersion')!([],signal),'"3.0.37"');
 assert.deepEqual(JSON.parse(String(await routes.get('dart.getLocaleInfo')!([],signal))),{language:'zh',locale:'zh-CN',systemLocale:'zh-Hant-TW',timezoneOffset:'+08:00',timezoneOffsetMinutes:480,timezoneName:'Asia/Taipei',timeZone:'Asia/Taipei',timeZoneIANA:'Asia/Taipei'});
});
test('负偏移和未知语言按源支持语言回退',async()=>{
 const routes=createDartToolRoutes({appVersion:'Unknown',locales:()=>[{languageTag:'de-DE',languageCode:'de'}],timeZone:()=> 'America/St_Johns',offsetMinutes:()=>-210});
 const v=JSON.parse(String(await routes.get('dart.getLocaleInfo')!([],signal)));assert.equal(v.language,'en');assert.equal(v.systemLocale,'de-DE');assert.equal(v.timezoneOffset,'-03:30');assert.equal(v.timezoneOffsetMinutes,-210);
});

test('提示桥解析 JSON 或对象，保留标题、类型、时长和取消行为',async()=>{
 const shown:unknown[]=[];const routes=createDartToolRoutes({appVersion:'3',locales:()=>[],timeZone:()=>'',offsetMinutes:()=>0,showToast:async value=>{shown.push(value);}}),toast=routes.get('flutter.showToast')!;
 assert.equal(await toast([JSON.stringify({message:'完成',title:'下载',level:'success',seconds:4})],signal),'');
 await toast([{message:'失败',level:'error'}],signal);await toast([{message:'普通',level:'unknown'}],signal);
 assert.deepEqual(shown,[{title:'下载',description:'完成',type:'success',duration:4000},{title:'失败',type:'error',duration:5000},{title:'普通',type:'info',duration:2000}]);
 const cancelled=new AbortController();cancelled.abort();await toast([{message:'取消'}],cancelled.signal);assert.equal(shown.length,3);
 await assert.rejects(Promise.resolve().then(()=>toast(['not-json'],signal)));
});
