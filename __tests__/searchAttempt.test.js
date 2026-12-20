import {makeSearchAttempt,makeSearchRetry} from '../src/plugin/searchAttempt';
import {searchOnlineComics} from '../src/reader/onlineComic';

test('保存跳页请求的查询和响应游标以供失败后原样重试',()=>{
 const selected={sort:'new',category:'comic'},response={cursor:'page-2',category:'server'};
 const attempt=makeSearchAttempt(4,true,'reader',selected,response);
 selected.sort='old';response.cursor='changed';
 expect(attempt).toEqual({page:4,jump:true,query:'reader',extern:{category:'server',cursor:'page-2'}});
 expect(makeSearchAttempt(1,false,'new',selected,response).extern).toEqual({sort:'old',category:'comic'});
 expect(makeSearchAttempt(2,false,'reader',selected,{}).extern).toEqual({});
 expect(makeSearchAttempt(2,false,'reader',selected).extern).toEqual({sort:'old',category:'comic'});
});

test('重试使用页面保存的搜索事件，而非失败的跳页或下一页事件',()=>{
 const initial=makeSearchAttempt(1,false,'reader',{filter:'initial'});
 expect(makeSearchRetry(null,initial)).toEqual({...initial,jump:true});
 const saved=makeSearchAttempt(3,false,'reader',{}, {cursor:'saved'});
 const failed=makeSearchAttempt(4,true,'reader',{}, {cursor:'failed'});
 expect(makeSearchRetry(saved,failed)).toEqual({page:3,jump:true,query:'reader',extern:{cursor:'saved'}});
 expect(makeSearchRetry(saved,failed,false)).toEqual({page:3,jump:false,query:'reader',extern:{cursor:'saved'}});
});

test('插件响应没有 extern 时跳页不沿用首次筛选参数',async()=>{
 const plugin={call:jest.fn().mockResolvedValueOnce({data:{items:[],paging:{page:1}}}).mockResolvedValueOnce({data:{items:[],paging:{page:4}}})};
 const initial=makeSearchAttempt(1,false,'reader',{obsolete:'old'});
 const first=await searchOnlineComics(plugin,{keyword:initial.query,page:initial.page,isSearchAggregate:false,extern:initial.extern});
 const jump=makeSearchAttempt(4,true,initial.query,initial.extern,first.extern);
 await searchOnlineComics(plugin,{keyword:jump.query,page:jump.page,isSearchAggregate:false,extern:jump.extern});
 expect(plugin.call).toHaveBeenLastCalledWith('searchComic',[{keyword:'reader',page:4,isSearchAggregate:false,extern:{}}]);
});
