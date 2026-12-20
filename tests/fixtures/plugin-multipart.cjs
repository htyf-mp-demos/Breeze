module.exports={
 getInfo(){return {uuid:'breeze-multipart-fixture97',name:'表单上传测试97',version:'1.0.0'}},
 getSettingsBundle(){return {scheme:{sections:[]},data:{values:{}}}},
 getCapabilitiesBundle(){return {scheme:{actions:[{label:'发送测试表单',fnPath:'sendForm'}]},data:{}}},
 async sendForm(){const data=new FormData();data.append('title','测试漫画');data.append('upload',new File([new Uint8Array([0,128,255,13,10,42])],'sample.bin',{type:'application/octet-stream'}));const r=await fetch('http://127.0.0.1:8126/upload',{method:'POST',body:data});return {message:r.ok?'表单发送成功':'表单发送失败: '+r.status}}
};
