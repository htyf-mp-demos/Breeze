let attempts=0;
module.exports={
 getInfo(){return {uuid:'breeze-search-status-286',name:'搜索状态测试286',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'测试搜索状态',action:{type:'openSearch',payload:{keyword:'测试'}}}]}}}]}}},
 searchComic(){attempts++;if(attempts===1)throw new Error('本机搜索加载失败');return {data:{items:[],paging:{page:1,pages:1,total:0,hasReachedMax:true}}}},
};
