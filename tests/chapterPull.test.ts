import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ChapterPullTracker} from '../src/reader/chapterPull';

test('在列表边缘继续拉动屏高八分之一后切换章节',()=>{
  const top=new ChapterPullTracker(400,0,1000);
  top.observe(499,0,1000);assert.equal(top.direction(800),null);
  top.observe(500,0,1000);assert.equal(top.direction(800),'previous');
  const bottom=new ChapterPullTracker(400,1000,1000);
  bottom.observe(300,1000,1000);assert.equal(bottom.direction(800),'next');
  assert.equal(bottom.direction(0),null);
});

test('从中途滚到边缘时只计到达边缘后的拉动位移',()=>{
  const top=new ChapterPullTracker(100,300,1000);
  top.observe(400,20,1000);top.observe(420,0,1000);
  assert.equal(top.direction(800),null);
  top.observe(520,0,1000);assert.equal(top.direction(800),'previous');
  const bottom=new ChapterPullTracker(700,500,1000);
  bottom.observe(400,980,1000);bottom.observe(380,1000,1000);
  assert.equal(bottom.direction(800),null);
  bottom.observe(280,1000,1000);assert.equal(bottom.direction(800),'next');
});

test('滚离边缘或内容追加后清除原拉动锚点',()=>{
  const t=new ChapterPullTracker(400,1000,1000);
  t.observe(350,1000,1000);t.scroll(1000,1400);
  t.observe(200,1000,1400);assert.equal(t.direction(800),null);
  t.observe(180,1400,1400);t.observe(80,1400,1400);assert.equal(t.direction(800),'next');
});

test('拉动提示区分继续拉动和松手，并在回退后清除',()=>{
  const top=new ChapterPullTracker(400,0,1000);
  top.observe(402,0,1000);assert.equal(top.feedback(800),null);
  top.observe(450,0,1000);assert.deepEqual(top.feedback(800),{direction:'previous',armed:false});
  top.observe(500,0,1000);assert.deepEqual(top.feedback(800),{direction:'previous',armed:true});
  top.observe(400,0,1000);assert.equal(top.feedback(800),null);
  const bottom=new ChapterPullTracker(400,1000,1000);
  bottom.observe(350,1000,1000);assert.deepEqual(bottom.feedback(800),{direction:'next',armed:false});
  bottom.observe(300,1000,1000);assert.deepEqual(bottom.feedback(800),{direction:'next',armed:true});
});
