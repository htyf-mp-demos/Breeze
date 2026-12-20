import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergeFollowRecords,parseFollowRecord} from '../src/sync/followRecord';

const record={uniqueKey:'plugin:comic',source:'plugin',comicId:'comic',title:'漫画',description:'简介',cover:'{}',creator:'{}',titleMeta:'[]',metadata:'[]',lastChapterCount:1,detectedChapterCount:2,detectedChapterTitle:'第二章',hasUpdate:true,updateTime:'2026-01-01T00:00:00Z',deleted:false,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00.000001Z',schemaVersion:2};

test('旧源记录缺少章节标题时使用源端默认值，去除本地 id 并保留扩展字段',()=>{
  const {detectedChapterTitle:_,...old}=record;
  const parsed=parseFollowRecord({...old,id:42,extra:'保留'});
  assert.equal(parsed.detectedChapterTitle,'');assert.equal(parsed.extra,'保留');assert.equal('id' in parsed,false);
});
test('按微秒更新时间合并并保留删除标记；相同时间保留本地',()=>{
  const newer={...record,updatedAt:'2026-01-02T00:00:00.000002Z',deleted:true};
  assert.equal(mergeFollowRecords([record],[newer])[0].deleted,true);
  assert.equal(mergeFollowRecords([record],[{...record,deleted:true}])[0].deleted,false);
  assert.equal(record.deleted,false);
});
test('拒绝损坏字段和身份不一致的记录',()=>{
  assert.throws(()=>parseFollowRecord({...record,uniqueKey:'other'}));
  assert.throws(()=>parseFollowRecord({...record,hasUpdate:'true'}));
  assert.throws(()=>mergeFollowRecords([record],[{...record,updatedAt:'invalid'}]));
});
