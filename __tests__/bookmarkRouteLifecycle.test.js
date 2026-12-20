import {BookmarkRouteLifecycle} from '../src/navigation/bookmarkRouteLifecycle';

test('重放与正常离开被区分，可重新打开且不重复入栈',()=>{
 const lifecycle=new BookmarkRouteLifecycle();
 expect(lifecycle.willOpen()).toBe(true);expect(lifecycle.willOpen()).toBe(false);
 expect(lifecycle.willReplay()).toBe(true);expect(lifecycle.didRemove()).toBe('replay');
 expect(lifecycle.willReplay()).toBe(false);expect(lifecycle.willOpen()).toBe(true);
 expect(lifecycle.didRemove()).toBe('exit');expect(lifecycle.willOpen()).toBe(true);
});

test('书签重放后保留原页面，正常退出时消费',()=>{
 const lifecycle=new BookmarkRouteLifecycle();
 expect(lifecycle.willOpen(null,'more')).toBe(true);
 expect(lifecycle.willReplay()).toBe(true);
 expect(lifecycle.didRemove()).toBe('replay');
 expect(lifecycle.willOpen()).toBe(true);
 expect(lifecycle.didRemove()).toBe('exit');
 expect(lifecycle.takeParentScreen()).toBe('more');
 expect(lifecycle.takeParentScreen()).toBeUndefined();
});
