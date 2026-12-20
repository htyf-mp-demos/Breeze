import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hideReaderStatusBar} from '../src/reader/systemBars';
test('仅在阅读菜单隐藏且未选择保留状态栏时隐藏',()=>{
  assert.equal(hideReaderStatusBar(true,false,false),true);
  assert.equal(hideReaderStatusBar(true,true,false),false);
  assert.equal(hideReaderStatusBar(true,false,true),false);
  assert.equal(hideReaderStatusBar(false,false,false),false);
});

test('纵向阅读仅在根视图不含顶部安全区时应用异形屏留白',async()=>{
  const {readerTopPadding}=await import('../src/reader/systemBars');
  assert.equal(readerTopPadding(true,false,false,47),47);
  assert.equal(readerTopPadding(false,false,false,47),0);
  assert.equal(readerTopPadding(true,true,false,47),47);
  assert.equal(readerTopPadding(true,false,true,47),0);
  assert.equal(readerTopPadding(true,false,false,-1),0);
  assert.equal(readerTopPadding(true,false,false,NaN),0);
});

test('条漫底部留白不随菜单显示改变',async()=>{
  const {readerBottomPadding}=await import('../src/reader/systemBars');
  assert.equal(readerBottomPadding(false,34),84);
  assert.equal(readerBottomPadding(true,34),84);
  assert.equal(readerBottomPadding(false,0),50);
  assert.equal(readerBottomPadding(false,-1),50);
  assert.equal(readerBottomPadding(false,NaN),50);
});
