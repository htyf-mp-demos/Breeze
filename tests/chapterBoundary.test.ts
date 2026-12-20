import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapterBoundary,chapterEntryPage} from '../src/reader/chapterBoundary';
import {slotForStoredPage} from '../src/reader/readerLayout';
test('边界导航只进入存在的相邻章节，向前进入末页',()=>{
  assert.deepEqual(chapterBoundary(1,3,'previous'),{index:0,lastPage:true});
  assert.deepEqual(chapterBoundary(1,3,'next'),{index:2,lastPage:false});
  assert.equal(chapterBoundary(0,3,'previous'),null);assert.equal(chapterBoundary(2,3,'next'),null);
  assert.equal(chapterEntryPage(-1,7),8);assert.equal(chapterEntryPage(-1,0),2);assert.equal(chapterEntryPage(5,7),5);
  assert.equal(slotForStoredPage(chapterEntryPage(-1,7),true,true,4),3);
});
