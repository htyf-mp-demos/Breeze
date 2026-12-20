import {BookmarkProbe,bookmarkReplayRequest} from '../src/plugin/searchBookmarkReplay';
const bookmark={source:'s',keyword:'猫',extern:{sort:'new',nextUrl:'old'},anchorComicId:'id',anchorPage:4,anchorIndex:2};
test('书签首次回放保持筛选和页码，并启用直达标记',()=>{
 expect(bookmarkReplayRequest(bookmark)).toEqual({keyword:'猫',page:4,isSearchAggregate:true,extern:{sort:'new',nextUrl:'old'}});
});
test('找不到锚点时按响应链接向后探测指定次数，再探测前一页',()=>{
 const probe=new BookmarkProbe(bookmark,2);
 expect(probe.next([{id:'other'}],{nextUrl:'n1',prevUrl:'p1'})).toEqual({kind:'fetch',url:'n1'});
 expect(probe.next([],{nextUrl:'n2',prevUrl:'p2'})).toEqual({kind:'fetch',url:'n2'});
 expect(probe.next([],{nextUrl:'n3',prevUrl:'p3'})).toEqual({kind:'fetch',url:'p3'});
 expect(probe.next([],{nextUrl:'n4',prevUrl:'p4'})).toEqual({kind:'missing'});
});
test('命中锚点时停止探测，无后续链接时尝试前一页',()=>{
 const found=new BookmarkProbe(bookmark,5);
 expect(found.next([{id:'other'},{id:'id'}],{})).toEqual({kind:'found',index:1});
 const probe=new BookmarkProbe(bookmark,5);
 expect(probe.next([],{prevUrl:'prev'})).toEqual({kind:'fetch',url:'prev'});
 expect(probe.next([],{})).toEqual({kind:'missing'});
});

test('回放使用图源响应链接找回锚点，并保持直达标志在请求顶层',async()=>{
 const {replaySearchBookmark}=require('../src/plugin/searchBookmarkReplay');
 const search=jest.fn().mockResolvedValueOnce({items:[{id:'old'}],extern:{nextUrl:'next',prevUrl:'back'}}).mockResolvedValueOnce({items:[{id:'id'}],extern:{currentUrl:'next'}});
 const result=await replaySearchBookmark(bookmark,2,search,()=>true);
 expect(search.mock.calls[0][0]).toEqual({keyword:'猫',page:4,isSearchAggregate:true,extern:{sort:'new',nextUrl:'old'}});
 expect(search.mock.calls[1][0]).toEqual({keyword:'猫',page:4,isSearchAggregate:true,extern:{nextUrl:'next',prevUrl:'back',currentUrl:'next'}});
 expect(result).toMatchObject({kind:'found',index:0,result:{items:[{id:'id'}]}});
});
test('取消后不继续探查也不交付迟到结果',async()=>{
 const {replaySearchBookmark}=require('../src/plugin/searchBookmarkReplay');
 let active=true;
 const result=await replaySearchBookmark(bookmark,2,async()=>{active=false;return {items:[],extern:{nextUrl:'next'}};},()=>active);
 expect(result).toEqual({kind:'cancelled'});
});
