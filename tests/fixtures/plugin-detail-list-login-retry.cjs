let loggedIn=false;
module.exports={
 getInfo(){return {uuid:'breeze-detail-list-login-281',name:'详情列表登录测试281',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开测试漫画',action:{type:'openComicInfo',payload:{comicId:'book'}}}]}}}]}}},
 getComicDetail({comicId}){return {data:{normal:{comicInfo:{id:comicId,title:'详情测试漫画',metadata:[{name:'分类',type:'tag',value:[{name:'打开作者列表',onTap:{type:'openComicList',payload:{scene:{title:'作者列表',body:{request:{fnPath:'getTestList'}}}}}}]}]},eps:[{id:'ep1',name:'第一章',order:1}]}}}},
 getTestList({page}){if(page===2&&!loggedIn)throw new Error(JSON.stringify({type:'unauthorized',message:'本机测试需要登录'}));return {data:{items:[{id:'book'+page,title:page===1?'登录前第一页':'登录后第二页'}],hasReachedMax:page>=2}}},
 getLoginBundle(){return {scheme:{fields:[{key:'account',label:'测试账号',required:true}],action:{fnPath:'testLogin',submitText:'测试登录'}},data:{values:{account:'fixture'}}}},
 testLogin(){loggedIn=true;return {message:'测试登录成功'}},
};
