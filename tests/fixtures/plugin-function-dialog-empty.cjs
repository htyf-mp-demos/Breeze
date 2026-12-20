module.exports={
 getInfo(){return {uuid:'breeze-function-empty-273',name:'弹窗空内容测试273',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开空内容弹窗',action:{type:'openPluginFunction',payload:{id:'empty',title:'空内容验证',presentation:'dialog'}}}]},page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'首页内容',action:{type:'none'}}]}}}]}}},
 getFunctionPage(){return {scheme:{body:{type:'list',children:[{type:'chip-list',key:'empty'},{type:'action-grid',key:'empty'},{type:'comic-grid',key:'empty',title:'不应显示的空标题'},{type:'chip-list',key:'items'}]}},data:{empty:[],items:[{label:'有效内容',action:{type:'none'}}]}}},
};
