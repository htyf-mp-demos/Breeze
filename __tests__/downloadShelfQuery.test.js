import {queryDownloadShelf} from '../src/reader/downloadShelfQuery';

test('下载目录保留旧记录并按链接归属显示，搜索跨目录',()=>{
 const a={source:'s',comicId:'a',title:'旧漫画',updatedAt:'2026-01-01T00:00:00.000Z'},b={source:'s',comicId:'b',title:'新漫画',updatedAt:'2026-02-01T00:00:00.000Z'};
 const links=[{typeData:'download',folderSyncId:'folder',comicUniqueKey:'s:b',deletedAt:null,createdAt:1772323200000}];
 expect(queryDownloadShelf([a,b],links,null,'','dd',()=>undefined).map(x=>x.comicId)).toEqual(['a']);
 expect(queryDownloadShelf([a,b],links,'folder','','dd',()=>undefined).map(x=>x.comicId)).toEqual(['b']);
 expect(queryDownloadShelf([a,b],links,null,'漫画','dd',()=>undefined).map(x=>x.comicId)).toEqual(['b','a']);
});
test('按阅读时间排序，未读记录放在后面',()=>{
 const a={source:'s',comicId:'a',title:'A',updatedAt:'2026-01-01T00:00:00.000Z'},b={source:'s',comicId:'b',title:'B',updatedAt:'2026-02-01T00:00:00.000Z'};
 expect(queryDownloadShelf([a,b],[],null,'','vd',item=>item.comicId==='a'?'2026-04-01T00:00:00.000Z':undefined).map(x=>x.comicId)).toEqual(['a','b']);
});
test('图源筛选与跨目录关键词组合，空选择不过滤',()=>{
 const a={source:'a',comicId:'1',title:'漫画甲',updatedAt:'2026-01-01T00:00:00Z'},b={source:'b',comicId:'2',title:'漫画乙',updatedAt:'2026-01-02T00:00:00Z'};
 const links=[{typeData:'download',folderSyncId:'folder',comicUniqueKey:'b:2',deletedAt:null,createdAt:1}];
 expect(queryDownloadShelf([a,b],links,null,'漫画','dd',()=>undefined,['b']).map(x=>x.comicId)).toEqual(['2']);
 expect(queryDownloadShelf([a,b],links,null,'漫画','dd',()=>undefined,[]).map(x=>x.comicId).sort()).toEqual(['1','2']);
});
test('观看时间相同或未读时按最近下载时间排序，同时间按漫画标识稳定排序',()=>{
 const item=(comicId,downloadedAt)=>({source:'s',comicId,title:comicId,updatedAt:'2026-05-01T00:00:00Z',downloadedAt});
 const a=item('a','2026-01-01T00:00:00Z'),b=item('b','2026-02-01T00:00:00Z'),c=item('c','2026-02-01T00:00:00Z');
 const links=[{typeData:'download',folderSyncId:null,comicUniqueKey:'s:a',deletedAt:null,createdAt:Date.parse('2026-06-01T00:00:00Z')},{typeData:'download',folderSyncId:null,comicUniqueKey:'s:b',deletedAt:null,createdAt:1},{typeData:'download',folderSyncId:null,comicUniqueKey:'s:c',deletedAt:null,createdAt:2}];
 expect(queryDownloadShelf([c,a,b],links,null,'','vd',()=>undefined).map(x=>x.comicId)).toEqual(['b','c','a']);
 expect(queryDownloadShelf([c,b,a],links,null,'','va',()=>undefined).map(x=>x.comicId)).toEqual(['a','b','c']);
 expect(queryDownloadShelf([c,a,b],links,null,'','vd',()=> '2026-04-01T00:00:00Z').map(x=>x.comicId)).toEqual(['b','c','a']);
});
