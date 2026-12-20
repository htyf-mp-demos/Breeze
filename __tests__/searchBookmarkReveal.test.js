import {SearchBookmarkReveal} from '../src/plugin/searchBookmarkReveal';

beforeEach(()=>jest.useFakeTimers());
afterEach(()=>jest.useRealTimers());

test('多列将漫画序号换算成行，未测量时先滚近后按实际测量重试',()=>{
 let reveal;const list={scrollToIndex:jest.fn(({index})=>{if(list.scrollToIndex.mock.calls.length===1)reveal.onFailure({index,averageItemLength:92});}),scrollToOffset:jest.fn()};
 reveal=new SearchBookmarkReveal(()=>list);reveal.start(37,3);
 expect(list.scrollToIndex).toHaveBeenCalledWith({index:12,animated:true,viewPosition:0});
 expect(list.scrollToOffset).toHaveBeenCalledWith({offset:1104,animated:false});expect(reveal.pending).toBe(true);
 jest.advanceTimersByTime(150);expect(list.scrollToIndex).toHaveBeenCalledTimes(2);expect(reveal.pending).toBe(false);
});

test('取消或更换目标后旧重试不会滚动；未挂载时有限重试',()=>{
 let list=null;const reveal=new SearchBookmarkReveal(()=>list);reveal.start(40,1);expect(reveal.pending).toBe(true);
 reveal.cancel();list={scrollToIndex:jest.fn(),scrollToOffset:jest.fn()};jest.runAllTimers();expect(list.scrollToIndex).not.toHaveBeenCalled();
 list=null;reveal.start(1,1);jest.runAllTimers();expect(reveal.pending).toBe(false);
});

test('新的回放替代旧目标，忽略不属于当前目标的失败回调',()=>{
 let reveal;const list={scrollToIndex:jest.fn(({index})=>{if(index===9)reveal.onFailure({index,averageItemLength:0});}),scrollToOffset:jest.fn()};
 reveal=new SearchBookmarkReveal(()=>list);reveal.start(9,1);reveal.start(4,1);reveal.onFailure({index:9,averageItemLength:90});jest.runAllTimers();
 expect(list.scrollToIndex.mock.calls.map(call=>call[0].index)).toEqual([9,4]);expect(list.scrollToOffset).toHaveBeenCalledTimes(1);expect(reveal.pending).toBe(false);
});
