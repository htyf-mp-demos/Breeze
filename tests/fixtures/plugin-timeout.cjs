module.exports={
 getInfo(){return {uuid:'breeze-timeout-fixture100',name:'网络超时测试100',version:'1.0.0'}},
 getSettingsBundle(){return {scheme:{sections:[]},data:{values:{}}}},
 getCapabilitiesBundle(){return {scheme:{actions:[{label:'触发网络超时',fnPath:'checkTimeout'}]},data:{}}},
 async checkTimeout(){try{await fetch('http://127.0.0.1:8127/slow');return {message:'请求未超时'}}catch(e){return {message:'请求结果：'+String(e.message||e)}}}
};
