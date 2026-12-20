import {ReaderRouteBridge} from '../src/reader/readerRouteBridge';
test('阅读路由订阅控制器最新内容和返回回调，退出后清除引用',()=>{
 const bridge=new ReaderRouteBridge(),listener=jest.fn(),unsubscribe=bridge.subscribe(listener),onBack=jest.fn();
 expect(bridge.getSnapshot().active).toBe(false);
 bridge.publish({content:'reader',active:true,onBack});expect(listener).toHaveBeenCalledTimes(1);expect(bridge.getSnapshot().content).toBe('reader');bridge.getSnapshot().onBack();expect(onBack).toHaveBeenCalledTimes(1);
 bridge.clear();expect(bridge.getSnapshot().active).toBe(false);expect(bridge.getSnapshot().content).toBeNull();unsubscribe();bridge.publish({content:'new',active:true,onBack});expect(listener).toHaveBeenCalledTimes(2);
});
