import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readComicPreference,resolveComicDoubleTapMode,resolveComicDoubleTapSettings,writeComicPreference} from '../src/reader/comicPreference';
import {planLocalPreferenceBatch,snapshotLocalPreferences} from '../src/sync/planLocalPreferenceBatch';
import {RecoverableBatchStorage} from '../src/sync/recoverableBatch';
import {readerTopPadding} from '../src/reader/systemBars';
import {TapCoordinator} from '../src/reader/tapCoordinator';
import {shouldToggleReaderMenu} from '../src/reader/gesture';

function fixture(patch:Record<string,unknown>){
 const values=new Map<string,string>(),storage=new RecoverableBatchStorage({getString:key=>values.get(key),set:(key,value)=>{values.set(key,value);},getAllKeys:()=>[...values.keys()]});
 const record={uniqueKey:'p:c',source:'p',comicId:'c',updatedAt:'2099-01-01T00:00:00Z',deleted:false,overridesJson:JSON.stringify(patch)};
 storage.commit(planLocalPreferenceBatch(snapshotLocalPreferences(storage),[record]));return storage;
}
test('源端单个双击开关与全局值合并，缩放优先',()=>{
 const zoomOff=fixture({doubleTapZoom:false});assert.equal(resolveComicDoubleTapMode(zoomOff,'p','c','zoom'),'off');assert.equal(resolveComicDoubleTapMode(zoomOff,'p','c','menu'),'menu');
 const menuOn=fixture({doubleTapOpenMenu:true});assert.equal(resolveComicDoubleTapMode(menuOn,'p','c','off'),'menu');assert.equal(resolveComicDoubleTapMode(menuOn,'p','c','zoom'),'zoom');
 const both=fixture({doubleTapZoom:true,doubleTapOpenMenu:true});assert.equal(resolveComicDoubleTapMode(both,'p','c','off'),'zoom');
});
test('同时启用缩放与菜单时双击缩放，但单击只能关闭已显示的菜单',()=>{
 for(const [patch,global] of [[{doubleTapZoom:true,doubleTapOpenMenu:true},'off'],[{doubleTapZoom:true},'menu']] as const){
  const effective=resolveComicDoubleTapSettings(fixture(patch),'p','c',global);
  assert.deepEqual(effective,{mode:'zoom',menuEnabled:true});
  assert.equal(shouldToggleReaderMenu(effective.menuEnabled,false),false);
  assert.equal(shouldToggleReaderMenu(effective.menuEnabled,true),true);
 }
 const zoomOnly=resolveComicDoubleTapSettings(fixture({doubleTapZoom:true,doubleTapOpenMenu:false}),'p','c','off');
 assert.deepEqual(zoomOnly,{mode:'zoom',menuEnabled:false});assert.equal(shouldToggleReaderMenu(zoomOnly.menuEnabled,false),true);
});
test('本漫显式修改优先，墓碑及损坏记录回退全局',()=>{
 const storage=fixture({doubleTapZoom:false});writeComicPreference(storage,'p','c',{doubleTapMode:'menu'});
 assert.equal(readComicPreference(storage,'p','c').doubleTapMode,'menu');assert.equal(resolveComicDoubleTapMode(storage,'p','c','zoom'),'menu');
 storage.set('reader:comicPreference:v1:["p","c"]',JSON.stringify({__sync:{deleted:true},__sourcePatch:{doubleTapZoom:false}}));
 assert.equal(resolveComicDoubleTapMode(storage,'p','c','zoom'),'zoom');
 storage.set('reader:comicPreference:v1:["p","c"]','bad');assert.equal(resolveComicDoubleTapMode(storage,'p','c','menu'),'menu');
});
test('同步异形屏适配后本漫设置保留显式 false',()=>{
 const storage=fixture({comicReadTopContainer:false});
 assert.equal(readComicPreference(storage,'p','c').notchAdaptation,false);
});
test('同步的本漫异形屏开关覆盖全局并决定条漫顶部留白',()=>{
 for(const [patch,global,padding] of [[{comicReadTopContainer:false},true,0],[{comicReadTopContainer:true},false,62],[{},true,62],[{},false,0]] as const){
  const storage=fixture(patch),preference=readComicPreference(storage,'p','c');
  assert.equal(readerTopPadding(preference.notchAdaptation??global,false,false,62),padding);
 }
});
test('源端稀疏双击覆盖经合并后决定实际手势动作',()=>{
 const point={x:100,y:100},coordinator=new TapCoordinator();let single=0,zoom=0;
 const off=resolveComicDoubleTapMode(fixture({doubleTapZoom:false}),'p','c','zoom');
 coordinator.tap(point,off,()=>single++,()=>zoom++);coordinator.tap(point,off,()=>single++,()=>zoom++);
 assert.equal(single,2);assert.equal(zoom,0);
 const on=resolveComicDoubleTapMode(fixture({doubleTapZoom:true}),'p','c','off');
 coordinator.tap(point,on,()=>single++,()=>zoom++);coordinator.tap(point,on,()=>single++,()=>zoom++);
 assert.equal(single,2);assert.equal(zoom,1);coordinator.cancel();
});
