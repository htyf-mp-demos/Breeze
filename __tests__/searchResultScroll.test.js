import {SearchResultScroll,canLoadSearchPage,isSearchNearBottom} from '../src/plugin/searchResultScroll';

test('向下滚动隐藏菜单，向上滚动恢复，忽略回弹和无变化',()=>{
 const scroll=new SearchResultScroll();
 expect(scroll.update(0)).toBe(true);
 expect(scroll.update(80)).toBe(false);
 expect(scroll.update(80)).toBe(false);
 expect(scroll.update(60)).toBe(true);
 expect(scroll.update(-10)).toBe(true);
 expect(scroll.update(0)).toBe(true);
 scroll.reset();
 expect(scroll.update(20)).toBe(false);
});

test('搜索仅在允许翻页且滚动到末端时继续加载，书签选择期间不翻页',()=>{
 expect(isSearchNearBottom({contentHeight:1000,viewportHeight:500,offset:449})).toBe(false);
 expect(isSearchNearBottom({contentHeight:1000,viewportHeight:500,offset:450})).toBe(true);
 expect(isSearchNearBottom({contentHeight:300,viewportHeight:500,offset:-1})).toBe(false);
 expect(isSearchNearBottom({contentHeight:300,viewportHeight:500,offset:0})).toBe(true);
 expect(canLoadSearchPage({hasResults:true,hasReachedMax:false,busy:false,failed:false,bookmarkPicking:false})).toBe(true);
 for(const patch of [{hasResults:false},{hasReachedMax:true},{busy:true},{failed:true},{bookmarkPicking:true}])expect(canLoadSearchPage({hasResults:true,hasReachedMax:false,busy:false,failed:false,bookmarkPicking:false,...patch})).toBe(false);
});
