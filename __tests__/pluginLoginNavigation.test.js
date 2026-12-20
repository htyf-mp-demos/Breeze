import {cancelLoginSlider,finishPluginLogin,pluginLoginOrigin,resolveLoginSlider} from '../src/navigation/pluginLoginNavigation';

test('登录来源优先采用实际图源子页面，其他情况按主页面重试',()=>{
 expect(pluginLoginOrigin('PluginSettings','home')).toBe('pluginSettings');
 expect(pluginLoginOrigin('PluginManager','home')).toBe('pluginManager');
 expect(pluginLoginOrigin('PluginCloud','home')).toBe('pluginCloud');
 expect(pluginLoginOrigin('DiscoverList','discover')).toBe('discoverList');
 expect(pluginLoginOrigin('Main','home')).toBe('home');
 expect(pluginLoginOrigin('Main','cloudFavorites')).toBe('cloudFavorites');
 expect(pluginLoginOrigin('Main','detailList')).toBe('detailList');
 expect(pluginLoginOrigin('Reader','reader')).toBe('other');
});
test.each([['home','home'],['cloudFavorites','cloud'],['detailList','detailList'],['discoverList','discoverList'],['pluginManager',null],['pluginCloud',null],['other',null],['pluginSettings','settings']])('登录来源 %s 只恢复对应页面', (origin,retry)=>{
 const calls=[],actions={back:()=>calls.push('back'),home:()=>calls.push('home'),cloud:()=>calls.push('cloud'),detailList:()=>calls.push('detailList'),discoverList:()=>calls.push('discoverList'),settings:()=>calls.push('settings')};
 finishPluginLogin(origin,actions);
 expect(calls).toEqual(retry==='settings'?['back','settings']:retry?[retry,'back']:['back']);
});

test('滑块完成或取消时同步清除引用，迟到回调不能影响新请求',()=>{
 const events=[],ref={current:null};
 const first={resolve:value=>events.push([value,ref.current])};ref.current=first;
 expect(resolveLoginSlider(ref,first,'verified')).toBe(true);expect(ref.current).toBeNull();
 const second={resolve:value=>events.push([value,ref.current])};ref.current=second;
 expect(resolveLoginSlider(ref,first,'late')).toBe(false);expect(ref.current).toBe(second);
 expect(cancelLoginSlider(ref)).toBe(true);expect(cancelLoginSlider(ref)).toBe(false);
 expect(events).toEqual([['verified',null],[null,null]]);
});
