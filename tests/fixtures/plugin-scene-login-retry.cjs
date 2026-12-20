let loggedIn=false;
module.exports={
 getInfo(){return {uuid:'breeze-scene-login-retry-280',name:'场景登录重试测试280',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开登录测试列表',action:{type:'openComicList',payload:{scene:{title:'登录测试列表',body:{request:{fnPath:'getTestList'}}}}}}]}}}]}}},
 getTestList(){if(!loggedIn)throw new Error(JSON.stringify({type:'unauthorized',message:'本机测试需要登录'}));return {data:{items:[{id:'book',title:'登录后漫画'}],hasReachedMax:true}}},
 getLoginBundle(){return {scheme:{fields:[{key:'account',label:'测试账号',required:true}],action:{fnPath:'testLogin',submitText:'测试登录'}},data:{values:{account:'fixture'}}}},
 testLogin(){loggedIn=true;return {message:'测试登录成功'}},
};
