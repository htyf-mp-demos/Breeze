import {columnRestoreAttempt,columnRestoreProbe,columnRestoreReached} from '../src/reader/columnRestoration';

test('列表同步报告未测量时仅安排退避重试，成功定位后才安排校验',()=>{
 let failures=0;const retries=[],verifications=[];
 const attempt=scroll=>{if(columnRestoreAttempt(scroll,()=>failures))verifications.push(260);};
 const notMeasured=()=>{const probe=columnRestoreProbe(80,500,800,++failures);retries.push(probe.delay);};
 attempt(notMeasured);attempt(notMeasured);
 expect(retries).toEqual([200,400]);expect(verifications).toEqual([]);
 attempt(()=>{});expect(verifications).toEqual([260]);
});

test('恢复时顶部留白露出前一页也可完成定位，未露出目标页不能完成',()=>{
 const state={targetKey:'10',visibleKeys:['9','10'],offset:4000,viewport:800,content:9000,leadingOffset:5,targetTop:4005};
 expect(columnRestoreReached(state)).toBe(true);
 expect(columnRestoreReached({...state,visibleKeys:['9']})).toBe(false);
 expect(columnRestoreReached({...state,targetTop:4400})).toBe(false);
 expect(columnRestoreReached({...state,targetTop:null})).toBe(false);
 expect(columnRestoreReached({...state,leadingOffset:0})).toBe(false);
});
