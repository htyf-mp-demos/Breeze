import {test} from 'node:test';
import assert from 'node:assert/strict';
import {queryFavoriteShelf} from '../src/reader/favoriteShelfQuery';
import type {FavoriteComic} from '../src/reader/favoriteStore';
import type {SyncLink} from '../src/sync/folderLinkMerge';
const favorite=(id:string,title:string,createdAt:string):FavoriteComic=>({source:'p',comicId:id,title,description:'',cover:{},creator:{name:'作家'},titleMeta:[],metadata:[],createdAt,updatedAt:createdAt,deleted:false});
const a=favorite('a','風之旅','2026-01-01T00:00:00Z'),b=favorite('b','猫','2026-01-02T00:00:00Z'),c=favorite('c','海','2026-01-03T00:00:00Z');
const link=(id:string,folder:string|null,createdAt:number):SyncLink=>({uniqueKey:`p:${id}|${folder??''}|favorite`,comicUniqueKey:`p:${id}`,folderSyncId:folder,typeData:'favorite',versionVectorJson:'{}',deletedAt:null,createdAt,updatedAt:createdAt});
const links=[link('a','folder',1),link('a',null,3),link('b','folder',2)];
test('在子目录中搜索全局并繁简匹配，重复链接只返回一部',()=>{
 assert.deepEqual(queryFavoriteShelf([a,b,c],links,'folder','风之','dd',()=>undefined).map(x=>x.comicId),['a']);
 assert.deepEqual(queryFavoriteShelf([a,b,c],links,'folder','作家','dd',()=>undefined).map(x=>x.comicId).sort(),['a','b','c']);
 assert.deepEqual(queryFavoriteShelf([a,b,c],links,'folder','','dd',()=>undefined).map(x=>x.comicId),['b','a']);
});
test('添加时间与阅读时间排序，并将未读项放在已读项之后',()=>{
 const rootLinks=[link('a',null,3),link('b',null,2),link('c',null,1)],history=(item:FavoriteComic)=>item.comicId==='a'?'2026-01-02T00:00:00Z':item.comicId==='b'?'2026-01-01T00:00:00Z':undefined;
 assert.deepEqual(queryFavoriteShelf([a,b,c],rootLinks,null,'','da',history).map(x=>x.comicId),['c','b','a']);
 assert.deepEqual(queryFavoriteShelf([a,b,c],rootLinks,null,'','vd',history).map(x=>x.comicId),['a','b','c']);
 assert.deepEqual(queryFavoriteShelf([a,b,c],rootLinks,null,'','va',history).map(x=>x.comicId),['b','a','c']);
});
test('图源筛选可组合关键词，空白和空选择表示不过滤',()=>{
 const other={...c,source:'other'};
 assert.deepEqual(queryFavoriteShelf([a,b,other],links,'folder','作家','dd',()=>undefined,['other']).map(x=>x.comicId),['c']);
 assert.deepEqual(queryFavoriteShelf([a,b,other],links,null,'','dd',()=>undefined,[' ','p']).map(x=>x.comicId),['a']);
 assert.equal(queryFavoriteShelf([a,b,other],links,null,'作家','dd',()=>undefined,[]).length,3);
});
