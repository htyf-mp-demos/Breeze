import {ReaderSettingsBridge} from '../src/settings/readerSettingsBridge';

test('仅激活时打开设置，旧页面解绑不影响新页面',()=>{
 const bridge=new ReaderSettingsBridge(),first=jest.fn(),second=jest.fn();
 expect(bridge.open()).toBe(false);
 const releaseFirst=bridge.bind(first);expect(bridge.open()).toBe(true);expect(first).toHaveBeenCalledTimes(1);
 const releaseSecond=bridge.bind(second);releaseFirst();expect(bridge.open()).toBe(true);expect(second).toHaveBeenCalledTimes(1);
 releaseSecond();expect(bridge.open()).toBe(false);
});
