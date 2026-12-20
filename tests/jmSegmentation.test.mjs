import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {jmSegmentationCount,jmImageStrips} from '../src/reader/jmSegmentation.ts';
const md5 = text => createHash('md5').update(text).digest('hex');

test('章节边界、文件名和摘要末位 ASCII 求模与源规则一致', () => {
  assert.equal(jmSegmentationCount(220979,'https://host/a.jpg',md5),0);
  assert.equal(jmSegmentationCount(220980,'https://host/a.jpg',md5),10);
  assert.equal(jmSegmentationCount(268849,'https://host/a.jpg',md5),10);
  for (const id of [268850,421926,421927]) {
    const last=md5(`${id}page`).charCodeAt(31);
    assert.equal(jmSegmentationCount(id,'https://host/page.name.jpg?x=1',md5),(last%(id>421926?8:10))*2+2);
  }
});

test('逆序拼接保留余数并覆盖所有行，GIF 原样返回', () => {
  const strips=jmImageStrips(220980,'/a.jpg',23,false,md5);
  assert.equal(strips.length,10);
  assert.deepEqual(strips[0],{sourceY:18,destinationY:0,height:5});
  assert.deepEqual(strips.at(-1),{sourceY:0,destinationY:21,height:2});
  assert.equal(strips.reduce((n,s)=>n+s.height,0),23);
  assert.deepEqual(jmImageStrips(220980,'/a.gif',23,true,md5),[]);
  assert.deepEqual(jmImageStrips(1,'/a.jpg',23,false,md5),[]);
});
