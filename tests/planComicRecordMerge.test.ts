import {test} from 'node:test';
import assert from 'node:assert/strict';
import {historyToSync,favoriteToSync} from '../src/sync/comicRecordCodec';
import {planComicRecordMerge} from '../src/sync/planComicRecordMerge';

const base={source:'p',comicId:'c',title:'漫画',description:'简介',cover:{url:'cover'},creator:{name:'作者'},titleMeta:[],metadata:[],createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',deleted:false};
const history={...base,chapterId:'ep',chapterTitle:'第一章',chapterOrder:1,pageIndex:3,lastReadAt:'2026-01-02T00:00:00Z'};
test('历史较新页码和收藏删除标记按源端 LWW 合并，时间相同保留本地',()=>{
  const cloudHistory=historyToSync({...history,pageIndex:7,updatedAt:'2026-01-03T00:00:00Z'});
  const cloudFavorite=favoriteToSync({...base,deleted:true,updatedAt:'2026-01-04T00:00:00Z'});
  const result=planComicRecordMerge({localHistories:[history],localFavorites:[base],cloudHistories:[cloudHistory],cloudFavorites:[cloudFavorite]});
  assert.equal(result.histories[0].pageIndex,7);assert.equal(result.favorites[0].deleted,true);assert.equal(history.pageIndex,3);assert.equal(base.deleted,false);
  const tied=planComicRecordMerge({localHistories:[history],localFavorites:[],cloudHistories:[historyToSync({...history,pageIndex:9})],cloudFavorites:[]});assert.equal(tied.histories[0].pageIndex,3);
});
test('旧本地记录缺少元数据或远端记录损坏时拒绝生成合并方案',()=>{
  assert.throws(()=>planComicRecordMerge({localHistories:[{source:'p',comicId:'c',title:'',chapterId:'1',chapterTitle:'',chapterOrder:1,pageIndex:2,createdAt:base.createdAt,lastReadAt:base.updatedAt,updatedAt:base.updatedAt,deleted:false}],localFavorites:[],cloudHistories:[],cloudFavorites:[]}),/元数据/);
  assert.throws(()=>planComicRecordMerge({localHistories:[],localFavorites:[base],cloudHistories:[],cloudFavorites:[{...favoriteToSync(base),cover:'invalid'}]}),/元数据/);
});
