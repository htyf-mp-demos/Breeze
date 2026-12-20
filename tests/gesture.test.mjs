import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveTapAction} from '../src/reader/gesture.ts';
const base = {width: 300, height: 600, webtoon: false,
  tapPageTurnInWebtoon: true, mode: 'leftHand'};

test('中心区域的上下边界和左右边界保持源端闭开区间', () => {
  assert.equal(resolveTapAction({...base, x: 100, y: 200}), 'menu');
  assert.equal(resolveTapAction({...base, x: 200, y: 200}), 'previous');
  assert.equal(resolveTapAction({...base, x: 100, y: 400}), 'next');
});
test('非条漫按横向半屏，条漫按纵向半屏', () => {
  assert.equal(resolveTapAction({...base, x: 10, y: 500}), 'next');
  assert.equal(resolveTapAction({...base, x: 290, y: 10}), 'previous');
  assert.equal(resolveTapAction({...base, webtoon: true, x: 10, y: 500}), 'previous');
  assert.equal(resolveTapAction({...base, webtoon: true, mode: 'rightHand', x: 10, y: 500}), 'next');
});
test('关闭条漫点击翻页时任意位置均显示菜单；全屏模式翻下一页', () => {
  assert.equal(resolveTapAction({...base, webtoon: true, tapPageTurnInWebtoon: false, x: 0, y: 0}), 'menu');
  assert.equal(resolveTapAction({...base, mode: 'fullScreen', x: 0, y: 0}), 'next');
});
