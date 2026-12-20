import {searchOnlineComics} from '../src/reader/onlineComic';

test('搜索结果保留每条漫画的来源页与页内位置',async()=>{
 const plugin={call:jest.fn(async()=>({data:{paging:{page:3,pages:4,total:4},items:[{id:'a',title:'A'},{id:'b',title:'B'}]}}))};
 const result=await searchOnlineComics(plugin,{keyword:'cat',page:3,isSearchAggregate:false,extern:{}});
 expect(result.items.map(item=>[item.page,item.pageIndex])).toEqual([[3,0],[3,1]]);
});

test('使用请求页而非插件报告页作为锚点页，合并结果仍保留原页内序号',async()=>{
 const plugin={call:jest.fn(async(_name,[request])=>({data:{paging:{page:1},items:[{id:`${request.page}a`},{id:`${request.page}b`}]}}))};
 const first=await searchOnlineComics(plugin,{keyword:'x',page:2,isSearchAggregate:false,extern:{}});
 const second=await searchOnlineComics(plugin,{keyword:'x',page:3,isSearchAggregate:false,extern:{}});
 expect([...first.items,...second.items].map(item=>[item.id,item.page,item.pageIndex])).toEqual([['2a',2,0],['2b',2,1],['3a',3,0],['3b',3,1]]);
});

test('不同页中 ID 相同的漫画拥有不同的界面锚点',()=>{
 const {searchResultItemKey}=require('../src/plugin/searchBookmarkReplay');
 expect(searchResultItemKey({id:'same',page:1,pageIndex:0})).not.toEqual(searchResultItemKey({id:'same',page:2,pageIndex:0}));
});
