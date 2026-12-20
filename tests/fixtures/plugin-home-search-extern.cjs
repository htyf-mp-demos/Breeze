module.exports={
 getInfo(){return {uuid:'breeze-home-search-extern-284',name:'首页搜索参数测试284',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'搜索回退词',action:{type:'openSearch',payload:{keyword:'',blank:'  ',zero:0,tag:'外层',extern:{keyword:'回退词',tag:'内层'}}}}]}}}]}}},
 searchComic({keyword,extern}){const clean=!Object.prototype.hasOwnProperty.call(extern,'blank');return {data:{items:[{id:'result',title:`${keyword} ${extern.tag} ${extern.zero} ${clean?'无空白':'含空白'}`}],paging:{page:1,pages:1,total:1,hasReachedMax:true}}}},
};
