import {visibleSearchBookmarks,readBookmarkProbePages,saveBookmarkProbePages} from '../src/plugin/searchBookmarkFilter';
const entries=[{source:'a',updatedAt:20},{source:'b',updatedAt:5},{source:'a',updatedAt:10}];
test('空图源集合显示全部，按选定来源与更新时间排序',()=>{
 expect(visibleSearchBookmarks(entries,[],false).map(item=>item.updatedAt)).toEqual([20,10,5]);
 expect(visibleSearchBookmarks(entries,['a'],true).map(item=>item.updatedAt)).toEqual([10,20]);
 expect(entries.map(item=>item.updatedAt)).toEqual([20,5,10]);
});
test('邻页探查数持久化，未知值回退默认 3',()=>{
 const data=new Map(),storage={getString:key=>data.get(key),set:(key,value)=>data.set(key,value)};
 expect(readBookmarkProbePages(storage)).toBe(3);
 saveBookmarkProbePages(storage,0);expect(readBookmarkProbePages(storage)).toBe(0);
 saveBookmarkProbePages(storage,5);expect(readBookmarkProbePages(storage)).toBe(5);
 expect(()=>saveBookmarkProbePages(storage,4)).toThrow();data.set('search:bookmarkProbePages:v1','');expect(readBookmarkProbePages(storage)).toBe(3);
});
