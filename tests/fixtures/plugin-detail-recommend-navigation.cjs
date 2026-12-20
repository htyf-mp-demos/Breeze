const titles={parent:'推荐导航父漫画',child:'推荐导航子漫画',grandchild:'推荐导航孙漫画'};
module.exports={
 getInfo(){return {uuid:'breeze-detail-recommend-navigation-test',name:'推荐导航测试源',version:'1.0.0',haveHome:true}},
 init(){},isJm(){return false},
 getPluginHomePagesBundle(){return {data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开推荐导航父漫画',action:{type:'openComicInfo',payload:{comicId:'parent'}}}]}}}]}}},
 getComicDetail({comicId}){const next=comicId==='parent'?'child':comicId==='child'?'grandchild':null;return {data:{normal:{comicInfo:{id:comicId,title:titles[comicId]||comicId,description:'用于验证详情推荐返回'},eps:[{id:'ep1',name:'第一章',order:1}],recommend:next?[{id:next,title:titles[next],source:'breeze-detail-recommend-navigation-test',cover:{}}]:[]}}}},
 getReadSnapshot(){return {chapter:{id:'ep1',name:'第一章',pages:[{id:'p1',path:'p1.png',url:'http://127.0.0.1:8123/page.png'}]}}},
};
