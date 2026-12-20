import {detailRouteAction} from '../src/reader/detailRouteAction';
test('详情、阅读与返回时保持所需导航页面',()=>{expect(detailRouteAction('detail',['Main'],'Main')).toBe('push');expect(detailRouteAction('offlineDetail',['Main'],'Main')).toBe('push');expect(detailRouteAction('reader',['Main','Detail','Reader'],'Reader')).toBe('none');expect(detailRouteAction('detail',['Main','Detail'],'Detail')).toBe('none');expect(detailRouteAction('search',['Main','Detail'],'Detail')).toBe('pop');expect(detailRouteAction('search',['Main','Detail','Comments'],'Comments')).toBe('none');});

test('推荐详情逐级进栈，恢复父漫画后逐级出栈',()=>{const stack=['Main','Detail'];expect(detailRouteAction('detail',stack,'Detail',2)).toBe('push');expect(detailRouteAction('detail',[...stack,'Detail'],'Detail',2)).toBe('none');expect(detailRouteAction('detail',[...stack,'Detail'],'Detail',1)).toBe('pop');expect(detailRouteAction('detailList',[...stack,'Detail'],'Detail',1)).toBe('pop');expect(detailRouteAction('reader',[...stack,'Detail','Reader'],'Reader',2)).toBe('none');});

test('追更页面进入详情时在追更之上入栈，返回后仍保留追更页面',()=>{
 const follows=['Main','Follows'];
 expect(detailRouteAction('detail',follows,'Follows')).toBe('push');
 expect(detailRouteAction('reader',[...follows,'Detail','Reader'],'Reader')).toBe('none');
 expect(detailRouteAction('more',[...follows,'Detail'],'Detail')).toBe('pop');
 expect(detailRouteAction('more',follows,'Follows')).toBe('none');
});

test('聚合搜索与单图源结果均可进入详情并返回对应路由',()=>{
 for(const parent of ['Aggregate','AggregateResult']){
  const routes=['Main','Aggregate',...(parent==='AggregateResult'?['AggregateResult']:[])];
  expect(detailRouteAction('detail',routes,parent)).toBe('push');
  expect(detailRouteAction('search',[...routes,'Detail'],'Detail')).toBe('pop');
 }
});
