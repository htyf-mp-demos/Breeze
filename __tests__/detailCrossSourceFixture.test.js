import {detailListAction,detailSearchAction} from '../src/reader/detailMetadata';

const sourceA=require('../tests/fixtures/plugin-detail-cross-source-a.cjs');
const sourceB=require('../tests/fixtures/plugin-detail-cross-source-b.cjs');

test('跨源详情测试动作保留目标图源和搜索、列表参数',()=>{
 const [search,list]=sourceA.getComicDetail().data.normal.comicInfo.metadata[0].value.map(item=>item.onTap);
 const searchPlan=detailSearchAction(search,sourceA.getInfo().uuid);
 const listPlan=detailListAction(list,sourceA.getInfo().uuid);
 expect(searchPlan).toEqual({source:sourceB.getInfo().uuid,keyword:'跨源关键词',extern:{tag:'保留参数'}});
 expect(listPlan.source).toBe(sourceB.getInfo().uuid);
 expect(listPlan.title).toBe('跨源目标列表');
 expect(listPlan.scene.body.request.core.tag).toBe('列表参数');
 expect(sourceB.searchComic({...searchPlan,page:1}).data.items[0].title).toContain('保留参数');
 expect(sourceB.list(listPlan.scene.body.request.core).data.items[0].title).toContain('列表参数');
});
