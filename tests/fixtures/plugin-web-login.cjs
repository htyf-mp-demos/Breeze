module.exports={
 getInfo(){return {uuid:'breeze-weblogin-fixture101',name:'网页登录测试101',version:'1.0.0'}},
 getSettingsBundle(){return {scheme:{sections:[]},data:{values:{}}}},
 getCapabilitiesBundle(){return {scheme:{actions:[{label:'打开模拟登录',fnPath:'startLogin'}]},data:{}}},
 startLogin(){return {openUrl:'http://127.0.0.1:8128/login',redirectWatchUrl:'http://127.0.0.1:8128/done',setCookieFnPath:'acceptCookie'}},
 acceptCookie({cookie,url}){return {message:cookie.includes('test_session=synthetic_token_101')&&!cookie.includes('cf_clearance')&&url.includes('/done')?'登录 Cookie 同步成功':'登录 Cookie 校验失败'}}
};
