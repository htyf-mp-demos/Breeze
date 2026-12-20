import {test} from 'node:test';
import assert from 'node:assert/strict';
import {columnRestoreProbe,columnRestoreReached} from '../src/reader/columnRestoration';

test('未测量的远处页先按已知平均高度定位，持续重试并限制频率',()=>{
 assert.deepEqual(columnRestoreProbe(90,500,800,1),{offset:45000,delay:200});
 assert.deepEqual(columnRestoreProbe(90,500,800,9),{offset:45000,delay:1800});
 assert.deepEqual(columnRestoreProbe(90,500,800,100),{offset:45000,delay:2000});
});
test('初始平均高度未知时使用视口估算，异常数值不生成 NaN',()=>{
 assert.deepEqual(columnRestoreProbe(25,0,800,1),{offset:20000,delay:200});
 assert.deepEqual(columnRestoreProbe(25,NaN,0,NaN),{offset:25,delay:200});
});
test('短末页不能贴顶时，在列表末尾且目标可见可结束恢复',()=>{
 const state={targetKey:'2',visibleKeys:['1','2'],offset:700,viewport:500,content:1200};
 assert.equal(columnRestoreReached(state),true);
 assert.equal(columnRestoreReached({...state,offset:600}),false);
 assert.equal(columnRestoreReached({...state,visibleKeys:['1']}),false);
 assert.equal(columnRestoreReached({...state,viewport:0}),false);
 assert.equal(columnRestoreReached({...state,offset:NaN}),false);
 assert.equal(columnRestoreReached({...state,visibleKeys:['2'],offset:0}),true);
});
