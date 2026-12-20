import {test} from 'node:test';
import assert from 'node:assert/strict';
import {favoriteFromSync,favoriteToSync,historyFromSync,historyToSync} from '../src/sync/comicRecordCodec';

const base={source:'plugin',comicId:'book',title:'漫画',description:'简介',cover:{path:'封面'},creator:{name:'作者'},titleMeta:[{name:'测试'}],metadata:[{name:'分类',value:[{name:'冒险'}]}],createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-02T00:00:00.123456Z',deleted:true};
test('历史按源格式序列化并保留页码、元数据、微秒时间及删除标记',()=>{
  const item={...base,chapterId:'ep-1',chapterTitle:'第一章',chapterOrder:1,pageIndex:4,lastReadAt:'2026-01-02T00:00:00.100Z'};
  const wire=historyToSync(item);assert.equal(wire.uniqueKey,'plugin:book');assert.equal(wire.schemaVersion,2);assert.equal(typeof wire.cover,'string');
  assert.deepEqual(historyFromSync(wire),item);
});
test('收藏的源格式双向转换保留删除标记及结构化字段',()=>{
  const wire=favoriteToSync(base);assert.equal(wire.uniqueKey,'plugin:book');assert.deepEqual(favoriteFromSync(wire),base);
});
test('缺少元数据、身份不一致或未知版本时拒绝转换',()=>{
  assert.throws(()=>historyToSync({source:'p',comicId:'c',title:'旧记录',chapterId:'1',chapterTitle:'',chapterOrder:1,pageIndex:2,createdAt:base.createdAt,lastReadAt:base.updatedAt,updatedAt:base.updatedAt,deleted:false}),/元数据/);
  const wire=favoriteToSync(base);assert.throws(()=>favoriteFromSync({...wire,uniqueKey:'other'}),/记录无效/);
  assert.throws(()=>favoriteFromSync({...wire,schemaVersion:3}),/记录无效/);
  assert.throws(()=>favoriteFromSync({...wire,cover:'[]'}),/元数据/);
});
