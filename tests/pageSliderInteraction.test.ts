import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PageSliderInteraction} from '../src/reader/pageSliderInteraction';
const wait=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));

test('滑杆拖动更新提示和触觉，短暂停顿后只跳到最后位置',async()=>{
 const jumps:number[]=[],previews:(number|null)[]=[];let feedback=0;
 const slider=new PageSliderInteraction(0,{jump:step=>jumps.push(step),preview:step=>previews.push(step),haptic:()=>{feedback++;}});
 slider.start(0);slider.change(1);slider.change(4);slider.change(4);slider.finish(4);
 assert.equal(feedback,2);assert.deepEqual(previews,[null,1,4]);await wait(380);assert.deepEqual(jumps,[4]);await wait(350);assert.equal(previews.at(-1),null);slider.cancel();
});
test('离开控件时取消待执行跳页，随后可重新开始',async()=>{
 const jumps:number[]=[],slider=new PageSliderInteraction(2,{jump:step=>jumps.push(step),preview:()=>{},haptic:()=>{}});
 slider.start(2);slider.change(50);slider.cancel();await wait(350);assert.deepEqual(jumps,[]);
 slider.sync(7);slider.start(7);slider.finish(9);await wait(350);assert.deepEqual(jumps,[9]);slider.cancel();
});
