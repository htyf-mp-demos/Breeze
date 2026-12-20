import {test} from 'node:test';
import assert from 'node:assert/strict';
import {UnifiedComicPlugin} from '../src/plugin/unifiedComicPlugin';
import {detailListAction,detailSearchAction} from '../src/reader/detailMetadata';

test('详情动作内的图源字段按源端规则递归归一化到当前图源', async () => {
  const response={data:{actions:[
    {type:'openSearch',payload:{source:'other',keyword:'猫',extern:{tag:'animal'}}},
    {type:'openComicList',payload:{scene:{source:'other',title:'列表',body:{request:{fnPath:'list'}}}}},
  ]}};
  const plugin=new UnifiedComicPlugin('current',{call:async()=>response});
  const normalized=await plugin.call('getComicDetail',[{}]);
  const actions=(normalized.data as typeof response.data).actions;
  assert.deepEqual(detailSearchAction(actions[0],'current'),{source:'current',keyword:'猫',extern:{tag:'animal'}});
  const list=detailListAction(actions[1],'current');
  assert.equal(list?.source,'current');
  assert.equal(list?.scene.source,'current');
  assert.equal(response.data.actions[0].payload.source,'other');
});
