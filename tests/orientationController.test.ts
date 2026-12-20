import {test} from 'node:test';
import assert from 'node:assert/strict';
import {autoDoubleChange,isReaderTablet,OrientationController,readReaderOrientation} from '../src/reader/orientationController';
test('方向请求按提交顺序执行，失败后仍恢复自动旋转',async()=>{
  const events:string[]=[];let finish!:()=>void;
  const controller=new OrientationController({lockToPortrait:async()=>{events.push('portrait');await new Promise<void>(resolve=>{finish=resolve;});},lockToLandscapeLeft:async()=>{events.push('landscape');throw Error('native error');},unlockAllOrientations:async()=>{events.push('auto');}});
  const first=controller.set('portrait');const second=controller.set('landscape');const cleanup=controller.dispose();
  await Promise.resolve();await Promise.resolve();assert.deepEqual(events,['portrait']);finish();await first;await assert.rejects(second,/native error/);await cleanup;
  assert.deepEqual(events,['portrait','landscape','auto']);
});
test('自动双页检查有效值，尊重本漫双页覆盖并只在生效时重定位',()=>{
  assert.equal(autoDoubleChange(false,true,false),null);
  assert.deepEqual(autoDoubleChange(true,true,false),{globalDouble:true,reposition:true});
  assert.equal(autoDoubleChange(true,true,false,true),null);
  assert.deepEqual(autoDoubleChange(true,true,false,false),{globalDouble:true,reposition:false});
  assert.deepEqual(autoDoubleChange(true,false,true),{globalDouble:false,reposition:true});
  assert.equal(autoDoubleChange(true,false,true,false),null);
});
test('默认竖屏并按逻辑屏幕最短边判断平板',()=>{
  assert.equal(readReaderOrientation(undefined),'portrait');assert.equal(readReaderOrientation('auto'),'portrait');assert.equal(readReaderOrientation('landscape'),'landscape');
  assert.equal(isReaderTablet(599,1200),false);assert.equal(isReaderTablet(600,1200),true);assert.equal(isReaderTablet(1200,600),true);assert.equal(isReaderTablet(0,1000),false);
});
