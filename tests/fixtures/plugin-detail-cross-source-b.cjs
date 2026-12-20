// 独立目标源回显跨源参数，避免仅凭页面标题判断路由是否正确。
module.exports={
 getInfo(){return {uuid:'breeze-detail-cross-b',name:'详情跨源测试 B',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[]}}},
 searchComic({keyword,extern,page}){return {data:{items:[{id:'target',title:`搜索:${keyword} 参数:${extern.tag}`,cover:{}}],paging:{page,pages:1,total:1,hasReachedMax:true}}}},
 list({tag}){return {data:{items:[{id:'target',title:`列表:${tag}`,cover:{}}],hasReachedMax:true}}},
 getComicDetail(){return {data:{normal:{comicInfo:{id:'target',title:'目标漫画'},eps:[{id:'ep1',name:'第一章',order:1}]}}}},
};
