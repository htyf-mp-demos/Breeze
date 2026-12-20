import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planOfflineDetailAction} from '../src/reader/offlineDetailAction';

test('下载详情搜索保留图源与筛选参数，并拒绝不可用图源',()=>{
  const action={type:'openSearch',payload:{keyword:'猫',extern:{genre:'animal'}}};
  assert.deepEqual(planOfflineDetailAction(action,'original',id=>id==='original'),{kind:'search',source:'original',keyword:'猫',extern:{genre:'animal'}});
  assert.deepEqual(planOfflineDetailAction({...action,payload:{...action.payload,source:'other'}},'original',()=>false),{kind:'error',message:'该图源当前不可用'});
});
test('下载详情列表使用场景指定图源，网页动作不依赖图源',()=>{
  const action={type:'openComicList',payload:{scene:{source:'other',title:'列表',body:{request:{fnPath:'list'}}}}};
  const result=planOfflineDetailAction(action,'original',id=>id==='other');
  assert.equal(result.kind,'list');if(result.kind==='list'){assert.equal(result.source,'other');assert.equal(result.title,'列表');}
  assert.deepEqual(planOfflineDetailAction({type:'openWeb',payload:{url:'https://example.test/',title:'网页'}},'missing',()=>false),{kind:'web',page:{url:'https://example.test/',title:'网页'}});
  assert.deepEqual(planOfflineDetailAction({type:'openWeb',payload:{url:'file:///tmp/x'}},'original',()=>true),{kind:'error',message:'无效的网页链接'});
  assert.deepEqual(planOfflineDetailAction({},'original',()=>false),{kind:'none'});
});

test('下载详情识别前后有空白的动作类型',()=>{
 assert.deepEqual(planOfflineDetailAction({type:'  none  '},'source',()=>true),{kind:'none'});
 assert.deepEqual(planOfflineDetailAction({type:' openSearch ',payload:{keyword:12}},'source',()=>true),{kind:'search',source:'source',keyword:'12',extern:{}});
 assert.deepEqual(planOfflineDetailAction({type:' openWeb ',payload:{url:'https://example.test/'}},'source',()=>true),{kind:'web',page:{title:'网页',url:'https://example.test/'}});
});
