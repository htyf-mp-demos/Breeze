let failed=false;
module.exports={
 getInfo(){return {uuid:'breeze-search-pagination-287',name:'搜索分页参数测试287',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开分页搜索',action:{type:'openSearch',payload:{keyword:'分页测试',extern:{obsolete:'旧参数'}}}}]}}}]}}},
 searchComic({keyword,page,extern}){if(page===2&&!failed){failed=true;throw new Error('本机分页失败')};const title=page===1?'第一页':`${keyword} ${extern.cursor||'无游标'} ${Object.prototype.hasOwnProperty.call(extern,'obsolete')?'含旧参数':'无旧参数'}`;return {extern:{cursor:'下一页'},data:{items:[{id:'book'+page,title}],paging:{page,pages:2,total:2,hasReachedMax:page>=2}}}},
};
