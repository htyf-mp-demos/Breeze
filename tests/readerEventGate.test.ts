import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReaderEventGate} from '../src/reader/readerEventGate';

test('跳页、切章或退出后旧可见项事件不能覆盖新的阅读进度',()=>{
 const gate=new ReaderEventGate();let page=1;
 const previous=gate.capture(),save=(generation:number,value:number)=>{if(gate.accepts(generation))page=value;};
 gate.advance();const next=gate.capture();save(next,3);save(previous,1);assert.equal(page,3);
 gate.advance();save(next,2);assert.equal(page,3);
 const reopened=gate.capture();save(reopened,4);assert.equal(page,4);
});
