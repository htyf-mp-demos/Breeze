// 详情动作指向测试图源 B，用于验证跨源搜索与列表的往返。
module.exports={
 getInfo(){return {uuid:'breeze-detail-cross-a',name:'详情跨源测试 A',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开跨源详情',action:{type:'openComicInfo',payload:{comicId:'parent'}}}]}}}]}}},
 getComicDetail(){return {data:{normal:{comicInfo:{id:'parent',title:'跨源父漫画',metadata:[{name:'跨源操作',value:[{name:'跨源搜索',onTap:{type:'openSearch',payload:{source:'breeze-detail-cross-b',keyword:'跨源关键词',extern:{tag:'保留参数'}}}},{name:'跨源列表',onTap:{type:'openComicList',payload:{scene:{source:'breeze-detail-cross-b',title:'跨源目标列表',body:{request:{fnPath:'list',core:{tag:'列表参数'}}}}}}}]}]},eps:[{id:'ep1',name:'第一章',order:1}]}}}},
};
