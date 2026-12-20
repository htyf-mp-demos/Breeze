// 本机测试图源：书签初次回放时锚点移动到 nextUrl，供设备验证邻页找回。
module.exports = {
  getInfo(){return {uuid:'breeze-bookmark-probe261',name:'书签邻页测试261',version:'1.0.0'}},
  init(){},
  isJm(){return false},
  searchComic({page,isSearchAggregate,extern}){
    const moved=isSearchAggregate&&extern.currentUrl!=='next-test-page';
    const item=moved?{id:'other',title:'锚点移动前的页面'}:{id:'anchor',title:isSearchAggregate?'邻页已找回锚点':'邻页锚点漫画'};
    return {extern:moved?{nextUrl:'next-test-page'}:{},data:{paging:{page,pages:1,total:1,hasReachedMax:true},items:[{...item,cover:{}}]}};
  }
};
