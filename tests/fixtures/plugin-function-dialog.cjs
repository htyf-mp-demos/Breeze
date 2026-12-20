module.exports={
 getInfo(){return {uuid:'breeze-function-dialog-270',name:'首页弹窗测试270',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开弹窗',action:{type:'openPluginFunction',payload:{id:'dialog',title:'测试功能',presentation:'dialog'}}}]},page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'首页内容',action:{type:'none'}}]}}}]}}},
 getFunctionPage(){return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'弹窗内容',action:{type:'none'}},{label:'打开列表',action:{type:'openComicList',payload:{scene:{title:'弹窗列表',body:{request:{fnPath:'list'}}}}}}]}}},
 list(){return {data:{items:[{id:'book',title:'弹窗测试漫画',cover:{},metadata:[]}],hasReachedMax:true}}},
};
