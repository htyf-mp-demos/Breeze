import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapterPickerCurrentRow,chapterPickerRows,nextPickerProbeOffset} from '../src/reader/chapterPickerRows';
import type {OnlineChapter} from '../src/reader/chapterAdapter';
const chapter=(name:string,groupTitle:string):OnlineChapter=>({id:name,name,groupTitle,order:1,requestId:null,storageId:null,extern:{}});
test('单组省略组头，保留章节顺序',()=>{const rows=chapterPickerRows([chapter('一','卷一'),chapter('二','卷一')]);assert.deepEqual(rows.map(row=>row.kind==='chapter'&&row.chapterIndex),[0,1]);assert.equal(chapterPickerCurrentRow(rows,1),1);assert.equal(chapterPickerCurrentRow(rows,9),-1);});
test('交错分组按首次出现聚合，选择使用原章节索引',()=>{const rows=chapterPickerRows([chapter('一',' A '),chapter('二',''),chapter('三','A'),chapter('四','B')]);assert.deepEqual(rows.map(row=>row.kind==='group'?`组:${row.title}`:`章:${row.chapter.name}:${row.chapterIndex}`),['组:A','章:一:0','章:三:2','组:','章:二:1','组:B','章:四:3']);assert.equal(chapterPickerCurrentRow(rows,1),4);assert.equal(new Set(rows.map(row=>row.key)).size,rows.length);});
test('估算失败后从当前偏移继续前探，支持无效平均高度',()=>{const first=nextPickerProbeOffset(0,9,118,52,400);const second=nextPickerProbeOffset(first,60,118,64,400);assert.ok(first>4000);assert.ok(second>first);assert.equal(nextPickerProbeOffset(500,117,118,0,400),700);});
