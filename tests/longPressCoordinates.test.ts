import {test} from 'node:test';
import assert from 'node:assert/strict';
import {longPressPageInWindow} from '../src/reader/longPressPage';
import type {ReadPage} from '../src/reader/readSnapshot';
const page=(id:string):ReadPage=>({id,path:id,originalName:'',fileServer:'',storageChapterId:'',extern:{}});
test('窗口偏移及缩放后的双页命中按实际位置和边距选择图片',()=>{
 const first=page('1'),second=page('2'),pages=[first,second];
 // 实际项位于 x=100..500，内容居中占 80%。
 assert.equal(longPressPageInWindow(pages,120,100,400,.8),undefined);
 assert.equal(longPressPageInWindow(pages,180,100,400,.8),first);
 assert.equal(longPressPageInWindow(pages,420,100,400,.8),second);
 assert.equal(longPressPageInWindow(pages,480,100,400,.8),undefined);
 // 放大两倍并左移后，相同相对位置仍指向同一页。
 assert.equal(longPressPageInWindow(pages,-100,-260,800,.8),first);
 assert.equal(longPressPageInWindow(pages,380,-260,800,.8),second);
});
test('首页留白和无效测量不会打开错误图片',()=>{
 const p=page('1');assert.equal(longPressPageInWindow([undefined,p],75,0,100,1),p);
 assert.equal(longPressPageInWindow([undefined,p],25,0,100,1),undefined);
 assert.equal(longPressPageInWindow([p],10,0,0,1),undefined);
 assert.equal(longPressPageInWindow([p],10,0,100,NaN),undefined);
});
