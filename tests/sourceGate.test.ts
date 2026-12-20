import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SourceGate} from '../src/plugin/sourceGate';

test('切换立即阻止旧运行时，直到目标图源初始化完成',()=>{
  const gate=new SourceGate('old');
  assert.equal(gate.accepts('old'),false);
  gate.settle('old');
  assert.equal(gate.accepts('old'),true);
  assert.equal(gate.select('new'),true);
  assert.equal(gate.accepts('old'),false);
  assert.equal(gate.accepts('new'),false);
  assert.equal(gate.select('third'),false);
  gate.settle('old');
  assert.equal(gate.accepts('new'),false);
  gate.settle('new');
  assert.equal(gate.accepts('new'),true);
  assert.equal(gate.accepts('old'),false);
});

