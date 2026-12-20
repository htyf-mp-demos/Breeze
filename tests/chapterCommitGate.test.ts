import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ChapterCommitGate} from '../src/reader/chapterCommitGate';

test('成功后直到对应章节提交才能请求下一章',()=>{
 const next=new ChapterCommitGate();assert.equal(next.waiting,false);
 next.waitFor(4);assert.equal(next.waiting,true);
 next.committed([1,2,3]);assert.equal(next.waiting,true);
 next.committed([1,2,3,4]);assert.equal(next.waiting,false);
 next.waitFor(5);next.committed([0,1,2,3,4]);assert.equal(next.waiting,true);
 next.committed([0,1,2,3,4,5]);assert.equal(next.waiting,false);
});
test('前后章节可分别等待提交，插入另一方向不会释放',()=>{
 const previous=new ChapterCommitGate(),next=new ChapterCommitGate();previous.waitFor(0);next.waitFor(2);
 previous.committed([1,2]);next.committed([1,2]);assert.equal(previous.waiting,true);assert.equal(next.waiting,false);
 previous.committed([0,1,2]);assert.equal(previous.waiting,false);
});
