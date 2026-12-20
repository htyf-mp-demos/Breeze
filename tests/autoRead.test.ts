import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextAutoColumnOffset,nextAutoPage} from '../src/reader/autoRead';
test('条漫自动阅读按视口前进并限制末尾',()=>{
  assert.equal(nextAutoColumnOffset(100,500,3000),460);
  assert.equal(nextAutoColumnOffset(2400,500,3000),2500);
  assert.equal(nextAutoColumnOffset(0,500,200),0);
  assert.equal(nextAutoColumnOffset(5,0,200),5);
});
test('横向自动阅读在末页停止',()=>{
  assert.equal(nextAutoPage(0,4),1);
  assert.equal(nextAutoPage(3,4),3);
  assert.equal(nextAutoPage(0,0),0);
});

test('自定义步距和平滑帧按时间比例推进',()=>{
  assert.equal(nextAutoColumnOffset(0,1000,3000,50),500);
  assert.equal(nextAutoColumnOffset(0,1000,3000,50,0.1),50);
});
test('自动步距按窗口高度，末尾上限按列表视口高度',()=>{
  assert.equal(nextAutoColumnOffset(100,600,3000,50,1,800),500);
  assert.equal(nextAutoColumnOffset(2300,600,3000,50,1,800),2400);
  assert.equal(nextAutoColumnOffset(100,600,3000,50,0.1,800),140);
});
