import {historyListItem,downloadListItem,favoriteListItem} from '../src/reader/storedComicLayout';

test('历史详情以章节为副标题并保留封面和元数据',()=>{
 const record={source:'s',comicId:'id',title:'漫画',chapterTitle:'第十话',cover:{path:'cover'},metadata:[{type:'genre',value:['冒险']}]};
 expect(historyListItem(record)).toEqual({id:'id',title:'漫画',data:{cover:{path:'cover'},subtitle:'第十话',metadata:record.metadata}});
});
test('收藏详情保留图源提供的封面和分类',()=>{
 const item={comicId:'id',title:'收藏漫画',cover:{path:'c'},metadata:[{type:'author',value:['作者']}]};
 expect(favoriteListItem(item)).toEqual({id:'id',title:'收藏漫画',data:{cover:item.cover,metadata:item.metadata}});
});
test('离线漫画没有附加信息时仍可显示',()=>{
 expect(downloadListItem({comicId:'id',title:'',chapters:[]})).toEqual({id:'id',title:'id',data:{cover:{},metadata:[]}});
});
