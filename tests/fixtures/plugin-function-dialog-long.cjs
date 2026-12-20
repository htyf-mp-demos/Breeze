// 本地图源：验证功能弹窗的长内容、底部操作和嵌套页面返回。
module.exports={
 getInfo(){return {uuid:'breeze-function-long-409',name:'长功能弹窗测试',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开长弹窗',action:{type:'openPluginFunction',payload:{id:'dialog',title:'长功能弹窗',presentation:'dialog'}}}]},page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'首页内容',action:{type:'none'}}]}}}]}}},
 getFunctionPage(){return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:[...Array.from({length:80},(_,index)=>({label:`选项 ${String(index+1).padStart(2,'0')}`,action:{type:'none'}})),{label:'底部打开列表',action:{type:'openComicList',payload:{scene:{title:'弹窗子列表',body:{request:{fnPath:'list'}}}}}}]}}},
 list(){return {data:{items:[{id:'book',title:'弹窗子列表漫画',cover:{},metadata:[]}],hasReachedMax:true}}},
};
