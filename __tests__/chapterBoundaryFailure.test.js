import {beginChapterBoundary} from '../src/reader/chapterBoundary';
import {needsImageRefresh} from '../src/reader/imageRevision';
function fixture(){return {index:1,count:3,direction:'next',automatic:false,busy:false,gate:{current:false},failed:{current:false}};}
test('离线旧图无法打开时释放边界锁，保留原章节并允许手动重试',()=>{
 const state=fixture(),open=jest.fn(()=>!needsImageRefresh('bf99008d-010b-4f17-ac7c-61a9b57dc3d9',1,true));
 expect(beginChapterBoundary({...state,open})).toBe(false);expect(state.gate.current).toBe(false);expect(state.failed.current).toBe(true);expect(state.index).toBe(1);
 expect(beginChapterBoundary({...state,automatic:true,open})).toBe(false);expect(open).toHaveBeenCalledTimes(1);
 const success=jest.fn(()=>true);expect(beginChapterBoundary({...state,open:success})).toBe(true);expect(success).toHaveBeenCalledWith(2,false);expect(state.failed.current).toBe(false);expect(state.gate.current).toBe(true);
});
test('忙碌、越界和同步异常都不会留下新锁',()=>{
 const state=fixture(),open=jest.fn();expect(beginChapterBoundary({...state,busy:true,open})).toBe(false);expect(beginChapterBoundary({...state,index:2,open})).toBe(false);expect(open).not.toHaveBeenCalled();
 expect(()=>beginChapterBoundary({...state,open:()=>{throw Error('failure');}})).toThrow('failure');expect(state.gate.current).toBe(false);expect(state.failed.current).toBe(true);
});
test('上一章从末页进入，请求进行中阻止重复切换',()=>{
 const state=fixture(),open=jest.fn(()=>true);expect(beginChapterBoundary({...state,direction:'previous',open})).toBe(true);expect(open).toHaveBeenCalledWith(0,true);
 expect(beginChapterBoundary({...state,open})).toBe(false);expect(open).toHaveBeenCalledTimes(1);
});
