import {test} from 'node:test';
import assert from 'node:assert/strict';
import {batteryGlyph,batteryLabel,defaultReaderInfoSettings,networkGlyph,networkLabel,readReaderInfoSettings,readerClock,saveReaderInfoSettings} from '../src/reader/readerInfoSettings';
const memory=()=>{const values=new Map<string,string>();return {getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);},remove:(key:string)=>{values.delete(key);}};};
test('信息栏默认值、持久化和坏数据回退',()=>{const store=memory();assert.deepEqual(readReaderInfoSettings(store),defaultReaderInfoSettings);saveReaderInfoSettings(store,{...defaultReaderInfoSettings,showPage:false,vertical:'top',edge:99,fontSize:2});assert.deepEqual(readReaderInfoSettings(store),{...defaultReaderInfoSettings,showPage:false,vertical:'top',edge:48,fontSize:10});store.set('reader:infoSettings:v1','{');assert.deepEqual(readReaderInfoSettings(store),defaultReaderInfoSettings);});
test('信息栏网络与时间显示区分断网和未知',()=>{assert.equal(networkLabel(null),'网络未知');assert.equal(networkLabel({type:'wifi',isConnected:true}),'Wi-Fi');assert.equal(networkLabel({type:'wifi',isConnected:false}),'离线');assert.equal(networkLabel({type:'cellular',isConnected:true}),'移动网络');assert.equal(readerClock(new Date(2024,0,1,9,4)),'09:04');});

test('电量单位、充电状态和无效值',()=>{assert.equal(batteryLabel({batteryLevel:.42,batteryState:'charging'}),'⚡ 42%');assert.equal(batteryLabel({batteryLevel:1,batteryState:'full'}),'▰ 100%');assert.equal(batteryLabel({batteryLevel:-1}),'电量未知');assert.equal(batteryLabel(null),'电量未知');});

test('信息栏网络和电池图标按源端状态与电量阈值切换',()=>{
 assert.equal(networkGlyph({type:'wifi',isConnected:true}),58942);assert.equal(networkGlyph({type:'wifi',isConnected:false}),57818);assert.equal(networkGlyph({type:'cellular',isConnected:true}),57785);
 for(const [level,icon] of [[.95,57764],[.8,60370],[.6,60372],[.5,60386],[.3,60381],[.2,60384],[.1,60377],[.09,57756]])assert.equal(batteryGlyph({batteryLevel:level}),icon);
 assert.equal(batteryGlyph({batteryLevel:.2,batteryState:'charging'}),57763);assert.equal(batteryGlyph(null),57764);
});
