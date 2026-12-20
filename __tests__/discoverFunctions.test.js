import {discoverFunctions,discoverSearchPayload,isDiscoverDialogVisible} from '../src/plugin/discoverFunctions';

test('按源端补齐默认功能动作并覆盖动作中的图源',()=>{
 const info={data:{functions:[{id:'f',title:'功能'},{title:'列表',action:{type:'openComicList',payload:{source:'other',scene:{title:'榜单',source:'other'}}}},{title:'空按钮'}]}};
 const result=discoverFunctions(info,'origin');
 expect(result[0]).toEqual({title:'功能',enabled:true,action:{type:'openPluginFunction',payload:{id:'f',title:'功能',presentation:'page',source:'origin'}}});
 expect(result[1].action.payload).toEqual({source:'origin',scene:{title:'榜单',source:'origin'}});expect(result[2].enabled).toBe(false);
});
test('搜索参数保留显式 extern，忽略空参数与图源字段',()=>{
 expect(discoverSearchPayload({source:'x',keyword:'标题',tag:'分类',empty:' ',extern:{tag:'指定'}})).toEqual({keyword:'标题',extern:{tag:'指定',keyword:'标题'}});
 expect(discoverSearchPayload({extern:{keyword:'内层'}}).keyword).toBe('内层');
});
test('弹窗只属于具体导航页面，嵌套同名页面不会显示父弹窗',()=>{
 expect(isDiscoverDialogVisible('discover','function-parent','function-parent',0,1)).toBe(true);
 expect(isDiscoverDialogVisible('discover','function-child','function-parent',0,1)).toBe(false);
 expect(isDiscoverDialogVisible('discover','function-parent','function-parent',0,2)).toBe(false);
 expect(isDiscoverDialogVisible('detail','function-parent','function-parent',0,1)).toBe(false);
});
