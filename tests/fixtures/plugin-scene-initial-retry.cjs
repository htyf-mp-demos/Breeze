let attempts=0;
module.exports={
 getInfo(){return {uuid:'breeze-scene-initial-retry-279',name:'场景首次重试测试279',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'scene',title:'测试列表',scene:{body:{request:{fnPath:'getTestList'}}}}]}}},
 async getTestList(){attempts++;if(attempts===1)throw new Error('本机场景首次加载失败');return {data:{items:[],hasReachedMax:true}}},
};
