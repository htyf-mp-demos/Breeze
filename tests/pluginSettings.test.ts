import {test} from 'node:test';
import assert from 'node:assert/strict';
import {commitPluginSetting,loadPluginSettings,multiChoiceValues} from '../src/plugin/pluginSettings';
import {createPluginConfigRoutes} from '../src/plugin/configRoutes';
const makeStorage=()=>{const values=new Map<string,string>();return {values,storage:{getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}}};};
test('读取设置分组、混合选项和操作，缺少 capabilities 不阻碍设置',async()=>{
 const plugin={call:async(path:string)=>{if(path==='getCapabilitiesBundle')throw Error('missing');return {scheme:{sections:[{title:'阅读',fields:[{key:'language',kind:'choice',options:['en',{label:'中文',value:'zh'}]},{key:'flag',kind:'switch',persist:false}]}]},data:{values:{language:'en',flag:true}}};}};
 const s=await loadPluginSettings(plugin);assert.equal(s.sections[0].fields[0].label,'language');assert.deepEqual(s.sections[0].fields[0].options,[{label:'en',value:'en'},{label:'中文',value:'zh'}]);assert.equal(s.sections[0].fields[1].persist,false);assert.deepEqual(s.values,{language:'en',flag:true});assert.deepEqual(s.actions,[]);
 assert.deepEqual(multiChoiceValues({a:true,b:false,c:true}),['a','c']);
});
test('先执行图源回调，再以原有桥接协议持久化；回调失败不保存',async()=>{
 const {storage}=makeStorage(),events:string[]=[],field={key:'content.lang',kind:'choice',label:'语言',fnPath:'changed',persist:true,options:[]};
 const plugin={call:async(path:string,args:unknown[])=>{events.push(path);assert.deepEqual(args,[{key:'content.lang',value:'zh',extern:{}}]);return {ok:true};}};
 await commitPluginSetting(plugin,storage,'source',field,'zh');assert.deepEqual(events,['changed']);
 const load=createPluginConfigRoutes(storage,'source').get('load_plugin_config')!;
 assert.deepEqual(JSON.parse(String(await load(['content.lang','null'],new AbortController().signal))),{ok:true,value:'zh'});
 await assert.rejects(commitPluginSetting({call:async()=>{throw Error('failed');}},storage,'source',field,'en'),/failed/);
 assert.deepEqual(JSON.parse(String(await load(['content.lang','null'],new AbortController().signal))),{ok:true,value:'zh'});
 await commitPluginSetting(plugin,storage,'other',{...field,persist:false},'zh');assert.equal(storage.getString('plugin-config:other'),undefined);
});

test('需要网页登录的回调在宿主支持前不会写入设置',async()=>{
 const {storage}=makeStorage();const field={key:'web',kind:'switch',label:'登录',fnPath:'open',persist:true,options:[]};
 await assert.rejects(commitPluginSetting({call:async()=>({data:{action:{payload:{url:'https://example.test'}},setCookieFnPath:'setCookie'}})},storage,'source',field,true),/网页登录/);
 assert.equal(storage.getString('plugin-config:source'),undefined);
});

test('设置回调返回网页登录动作时交由宿主打开并保留设置',async()=>{
 const {storage}=makeStorage();const field={key:'web',kind:'switch',label:'登录',fnPath:'open',persist:true,options:[]};let opened='';
 await commitPluginSetting({call:async()=>({openUrl:'https://login.example.com/',setCookieFnPath:'setCookie'})},storage,'source',field,true,config=>{opened=config.openUrl;});
 assert.equal(opened,'https://login.example.com/');assert.ok(storage.getString('plugin-config:source'));
});
