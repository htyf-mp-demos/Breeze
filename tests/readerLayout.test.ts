import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pageAfterDoublePageToggle,storedPageForSlot, slotForStoredPage} from '../src/reader/readerLayout';
import {buildDoublePageSlots} from '../src/reader/slots';

test('单页、双页和首页留白遵循源历史页码换算',()=>{
  assert.deepEqual([0,1,2,3].map(i=>storedPageForSlot(i,false,false)),[2,3,4,5]);
  assert.deepEqual([0,1,2,3].map(i=>storedPageForSlot(i,true,false)),[2,4,6,8]);
  assert.deepEqual([0,1,2,3].map(i=>storedPageForSlot(i,true,true)),[2,3,5,7]);
  for(const blank of [false,true]) for(let i=0;i<5;i++) assert.equal(slotForStoredPage(storedPageForSlot(i,true,blank),true,blank,5),i);
  assert.equal(slotForStoredPage(999,false,false,3),2);
});

test('首页留白和奇数末页保持源端双页槽位',()=>{
  const entries=[1,2,3,4].map(value=>({type:'image' as const,value}));
  const slots=buildDoublePageSlots(entries,true);
  assert.deepEqual(slots.map(slot=>slot.type==='images'?[slot.left?.entry.value??null,slot.right?.entry.value??null]:[]),[[null,1],[2,3],[4,null]]);
});

test('单双页切换保留章节主图，包括首页留白',()=>{
 assert.equal(pageAfterDoublePageToggle(3,true,false,true,5),3);
 assert.equal(pageAfterDoublePageToggle(4,false,true,true,5),3);
 assert.equal(pageAfterDoublePageToggle(2,true,false,true,5),2);
 assert.equal(pageAfterDoublePageToggle(6,true,false,true,4),5);
 assert.equal(pageAfterDoublePageToggle(3,false,true,false,3),2);
 assert.equal(pageAfterDoublePageToggle(3,false,false,true,5),3);
});
