let attempts=0;
module.exports={
 getInfo(){return {uuid:'breeze-function-page-retry-274',name:'功能页重试测试274',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开功能页面',action:{type:'openPluginFunction',payload:{id:'page',title:'测试功能页',presentation:'page'}}}]},page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'首页内容',action:{type:'none'}}]}}}]}}},
 getFunctionPage(){attempts++;if(attempts===1)throw new Error('本机测试加载失败');return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'重试成功',action:{type:'none'}}]}}},
};
