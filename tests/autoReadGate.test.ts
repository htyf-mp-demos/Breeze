import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canAdvanceAutoRead} from '../src/reader/autoRead';

test('恢复、重锚、用户滚动或正在缩放时不自动前进',()=>{
 const ready={restoring:false,reanchoring:false,userScrolling:false,zoomInteracting:false};
 assert.equal(canAdvanceAutoRead(ready),true);
 for(const key of ['restoring','reanchoring','userScrolling','zoomInteracting'] as const)assert.equal(canAdvanceAutoRead({...ready,[key]:true}),false,key);
});
