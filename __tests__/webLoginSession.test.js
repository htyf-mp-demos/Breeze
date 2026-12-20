import {completeWebLoginSession,createWebLoginSession,disposeWebLoginSession,getWebLoginSession} from '../src/navigation/webLoginSession';

test('登录路由仅传递会话标识，完成时释放运行时并刷新一次设置',()=>{
 const onDispose=jest.fn(),onComplete=jest.fn();
 const session={config:{title:'登录',openUrl:'https://example.com'},plugin:{call:jest.fn()},onComplete,onDispose};
 const id=createWebLoginSession(session);
 expect(typeof id).toBe('number');
 expect(getWebLoginSession(id)).toBe(session);
 completeWebLoginSession(id,'登录成功');
 completeWebLoginSession(id,'重复结果');
 expect(getWebLoginSession(id)).toBeUndefined();
 expect(onDispose).toHaveBeenCalledTimes(1);
 expect(onComplete).toHaveBeenCalledTimes(1);
 expect(onComplete).toHaveBeenCalledWith('登录成功');
});

test('页面返回后释放会话，延迟登录结果不能触发返回或刷新',()=>{
 const onDispose=jest.fn(),onComplete=jest.fn();
 const id=createWebLoginSession({config:{},plugin:{},onComplete,onDispose});
 disposeWebLoginSession(id);
 disposeWebLoginSession(id);
 completeWebLoginSession(id,'迟到结果');
 expect(onDispose).toHaveBeenCalledTimes(1);
 expect(onComplete).not.toHaveBeenCalled();
});
