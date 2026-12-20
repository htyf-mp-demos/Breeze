module.exports={
 getInfo(){return {uuid:'breeze-function-grid-272',name:'弹窗网格测试272',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开网格弹窗',action:{type:'openPluginFunction',payload:{id:'grid',title:'网格弹窗',presentation:'dialog'}}}]},page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'首页内容',action:{type:'none'}}]}}}]}}},
 getFunctionPage(){return {scheme:{body:{type:'list',children:[{type:'action-grid',key:'tiles'},{type:'comic-grid',key:'comics',title:'漫画'}]}},data:{tiles:[{title:'分类一',action:{type:'none'}},{title:'分类二',action:{type:'none'}},{title:'分类三',action:{type:'none'}}],comics:[{id:'a',title:'漫画一',cover:{},metadata:[]},{id:'b',title:'漫画二',cover:{},metadata:[]}]}}},
};
