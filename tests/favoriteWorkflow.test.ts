import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runFavoriteWorkflow} from '../src/plugin/favoriteWorkflow';
import {PluginInvocationError} from '../src/plugin/bundleDispatcher';

test('从指定收藏夹移除时将目标传给图源工作流',async()=>{
 const calls:Array<[string,unknown[]]>=[];const plugin={call:async(path:string,args:unknown[])=>{calls.push([path,args]);return {status:'completed',favorited:true,committed:true};}};
 const result=await runFavoriteWorkflow({plugin,comicId:'comic',currentFavorite:true,action:'removeFromTarget',targetId:' folder ',allowLegacy:true,prompt:async()=>null});
 assert.equal(result.favorited,true);assert.deepEqual(calls[0],['startFavoriteAction',[{comicId:'comic',action:'removeFromTarget',currentFavorite:true,context:{target:{id:'folder'}},extern:{}}]]);
});

test('收藏工作流传递选择与 token，完成后返回图源状态',async()=>{
 const calls:Array<[string,unknown[]]>=[];const plugin={call:async(path:string,args:unknown[])=>{calls.push([path,args]);return path==='startFavoriteAction'?{status:'awaitingInput',continuationToken:'token',input:{type:'select',key:'folder',options:[{id:'1',label:'收藏夹'}]}}:{data:{status:'completed',favorited:true,committed:true}};}};
 const result=await runFavoriteWorkflow({plugin,comicId:'comic',currentFavorite:false,action:'add',allowLegacy:true,prompt:async()=>({key:'folder',value:'1'})});assert.equal(result.favorited,true);assert.equal(result.committed,true);assert.deepEqual(calls[1],['continueFavoriteAction',[{comicId:'comic',action:'add',continuationToken:'token',input:{key:'folder',value:'1'},extern:{}}]]);
});

test('取消时通知图源，失败和未完成不伪装成功',async()=>{
 const calls:Array<[string,unknown[]]>=[];const plugin={call:async(path:string,args:unknown[])=>{calls.push([path,args]);return path==='startFavoriteAction'?{status:'awaitingInput',continuationToken:'t',input:{type:'confirm'}}:{status:'cancelled',favorited:false,message:'取消'};}};
 const result=await runFavoriteWorkflow({plugin,comicId:'1',currentFavorite:false,action:'add',allowLegacy:true,prompt:async()=>null});assert.equal(result.status,'cancelled');assert.deepEqual((calls[1][1][0] as {input:unknown}).input,{cancelled:true});
 await assert.rejects(runFavoriteWorkflow({plugin:{call:async()=>({status:'failed',message:'无权限'})},comicId:'1',currentFavorite:false,action:'add',allowLegacy:true,prompt:async()=>null}),/无权限/);
 await assert.rejects(runFavoriteWorkflow({plugin:{call:async()=>({status:'completed'})},comicId:'1',currentFavorite:false,action:'add',allowLegacy:true,prompt:async()=>null}),/收藏状态/);
});

test('仅在缺失新协议时回退旧图源，选择文件夹后移动',async()=>{
 const calls:Array<[string,unknown[]]>=[];const plugin={call:async(path:string,args:unknown[])=>{calls.push([path,args]);if(path==='startFavoriteAction')throw new PluginInvocationError('stack',null,null,'target is not function: startFavoriteAction');if(path==='toggleFavorite')return {favorited:true,nextStep:'selectFolder'};if(path==='listFavoriteFolders')return {items:[{id:'f',name:'收藏夹'}]};return {ok:true};}};
 const result=await runFavoriteWorkflow({plugin,comicId:'1',currentFavorite:false,action:'add',allowLegacy:true,prompt:async()=>({value:'f'})});assert.equal(result.favorited,true);assert.deepEqual(calls[3],['moveFavoriteToFolder',[{comicId:'1',folderId:'f',folderName:'收藏夹',extern:{}}]]);
 await assert.rejects(runFavoriteWorkflow({plugin,comicId:'1',currentFavorite:false,action:'add',allowLegacy:false,prompt:async()=>null}),/不支持/);
 await assert.rejects(runFavoriteWorkflow({plugin:{call:async()=>{throw Error('网络失败');}},comicId:'1',currentFavorite:false,action:'add',allowLegacy:true,prompt:async()=>null}),/网络失败/);
});
