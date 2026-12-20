import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {useAutoRead} from '../src/reader/useAutoRead';
jest.mock('react-native',()=>{const state={currentState:'active',listener:null,addEventListener:jest.fn((_,listener)=>{state.listener=listener;return {remove:()=>{state.listener=null;}};})};return {AppState:state};});
const mockAppState=require('react-native').AppState;
global.IS_REACT_ACT_ENVIRONMENT=true;
function Reader({enabled,onTick,interval=1000}){useAutoRead(enabled,interval,onTick);return null;}
beforeEach(()=>{jest.useFakeTimers();mockAppState.currentState='active';});
afterEach(()=>{jest.clearAllTimers();jest.useRealTimers();});
test('自动阅读在后台与暂停时不翻页，恢复后重新计时',async()=>{
 const tick=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<Reader enabled onTick={tick}/>);});
 await act(async()=>jest.advanceTimersByTime(2000));expect(tick).toHaveBeenCalledTimes(2);
 await act(async()=>{mockAppState.currentState='background';mockAppState.listener('background');});await act(async()=>tree.update(<Reader enabled={false} onTick={tick}/>));await act(async()=>tree.update(<Reader enabled onTick={tick}/>));await act(async()=>jest.advanceTimersByTime(5000));expect(tick).toHaveBeenCalledTimes(2);
 await act(async()=>{mockAppState.currentState='active';mockAppState.listener('active');});await act(async()=>jest.advanceTimersByTime(1000));expect(tick).toHaveBeenCalledTimes(3);
 await act(async()=>tree.update(<Reader enabled={false} onTick={tick}/>));await act(async()=>jest.advanceTimersByTime(5000));expect(tick).toHaveBeenCalledTimes(3);
 await act(async()=>tree.update(<Reader enabled onTick={tick}/>));await act(async()=>jest.advanceTimersByTime(1000));expect(tick).toHaveBeenCalledTimes(4);
 await act(async()=>tree.unmount());await act(async()=>jest.advanceTimersByTime(5000));expect(tick).toHaveBeenCalledTimes(4);
});
test('平滑阅读限制长帧位移，切后台后丢弃旧时间基准',async()=>{
 let callback=null;global.requestAnimationFrame=fn=>{callback=fn;return 7;};global.cancelAnimationFrame=()=>{callback=null;};
 const tick=jest.fn();function Smooth(){useAutoRead(true,1000,tick,true);return null;}let tree;await act(async()=>{tree=TestRenderer.create(<Smooth/>);});
 await act(async()=>callback(100));expect(tick).not.toHaveBeenCalled();await act(async()=>callback(300));expect(tick).toHaveBeenLastCalledWith(48);
 await act(async()=>{mockAppState.currentState='background';mockAppState.listener('background');});expect(callback).toBeNull();
 await act(async()=>{mockAppState.currentState='active';mockAppState.listener('active');});await act(async()=>callback(10000));expect(tick).toHaveBeenCalledTimes(1);await act(async()=>callback(10016));expect(tick).toHaveBeenLastCalledWith(16);
 await act(async()=>tree.unmount());expect(callback).toBeNull();delete global.requestAnimationFrame;delete global.cancelAnimationFrame;
});
test('菜单阻止翻页但不重置分段计时，关闭后保持原有节拍',async()=>{
 const tick=jest.fn();function Gated({allowed}){useAutoRead(true,1000,tick,false,allowed);return null;}let tree;
 await act(async()=>{tree=TestRenderer.create(<Gated allowed/>);});
 await act(async()=>jest.advanceTimersByTime(600));
 await act(async()=>tree.update(<Gated allowed={false}/>));
 await act(async()=>jest.advanceTimersByTime(500));expect(tick).not.toHaveBeenCalled();
 await act(async()=>tree.update(<Gated allowed/>));
 await act(async()=>jest.advanceTimersByTime(899));expect(tick).not.toHaveBeenCalled();
 await act(async()=>jest.advanceTimersByTime(1));expect(tick).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});
test('平滑模式阻止翻页期间更新时间基准，恢复时不补跳',async()=>{
 let frame=null;global.requestAnimationFrame=fn=>{frame=fn;return 7;};global.cancelAnimationFrame=()=>{frame=null;};
 const tick=jest.fn();function Gated({allowed}){useAutoRead(true,1000,tick,true,allowed);return null;}let tree;
 await act(async()=>{tree=TestRenderer.create(<Gated allowed/>);});await act(async()=>frame(100));
 await act(async()=>tree.update(<Gated allowed={false}/>));await act(async()=>{frame(116);frame(132);});expect(tick).not.toHaveBeenCalled();
 await act(async()=>tree.update(<Gated allowed/>));await act(async()=>frame(148));expect(tick).toHaveBeenCalledTimes(1);expect(tick).toHaveBeenCalledWith(16);
 await act(async()=>tree.unmount());delete global.requestAnimationFrame;delete global.cancelAnimationFrame;
});
