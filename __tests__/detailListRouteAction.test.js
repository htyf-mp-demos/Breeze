import {detailListRouteAction} from '../src/reader/detailListRouteAction';

test('等待详情退出后按顺序压入列表，返回父详情先移除多余列表',()=>{
 expect(detailListRouteAction('detailList',[11],[],'Detail')).toEqual({kind:'none'});
 expect(detailListRouteAction('detailList',[11],[],'Aggregate')).toEqual({kind:'push',id:11});
 expect(detailListRouteAction('detailList',[11,22],[11],'DetailList')).toEqual({kind:'push',id:22});
 expect(detailListRouteAction('detail',[11],[11,22],'DetailList')).toEqual({kind:'pop'});
 expect(detailListRouteAction('detailList',[11],[11],'DetailList')).toEqual({kind:'none'});
 expect(detailListRouteAction('detail',[],[11],'Detail')).toEqual({kind:'none'});
});
test('来源切换后丢弃不再匹配的旧列表，再按新列表重建',()=>{
 expect(detailListRouteAction('detailList',[33],[11,22],'DetailList')).toEqual({kind:'pop'});
 expect(detailListRouteAction('detailList',[33],[11],'DetailList')).toEqual({kind:'pop'});
 expect(detailListRouteAction('detailList',[33],[],'Main')).toEqual({kind:'push',id:33});
 expect(detailListRouteAction('search',[],[11],'PluginLogin')).toEqual({kind:'none'});
});
