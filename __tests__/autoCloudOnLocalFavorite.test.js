import {autoCloudOnLocalFavorite} from '../src/reader/autoCloudOnLocalFavorite';
import {runFavoriteWorkflow,FavoriteUnsupportedError} from '../src/plugin/favoriteWorkflow';

test('只有启用且云端未收藏时才调用图源',async()=>{
 const execute=jest.fn().mockResolvedValue({status:'completed',favorited:true,committed:true,message:''});
 expect(await autoCloudOnLocalFavorite(false,false,execute)).toBeNull();
 expect(await autoCloudOnLocalFavorite(true,true,execute)).toBeNull();
 expect(execute).not.toHaveBeenCalled();
 expect((await autoCloudOnLocalFavorite(true,false,execute)).favorited).toBe(true);
 expect(execute).toHaveBeenCalledTimes(1);
});

test('自动收藏沿用图源的收藏夹选择协议并保留取消结果',async()=>{
 const call=jest.fn().mockResolvedValueOnce({status:'awaitingInput',continuationToken:'token',input:{type:'select',options:[{id:'a',label:'目录'}]}}).mockResolvedValueOnce({status:'cancelled',favorited:false,committed:false});
 const prompt=jest.fn().mockResolvedValue(null);
 const result=await autoCloudOnLocalFavorite(true,false,()=>runFavoriteWorkflow({plugin:{call},comicId:'comic',currentFavorite:false,action:'add',allowLegacy:false,prompt}));
 expect(prompt).toHaveBeenCalledTimes(1);expect(result.status).toBe('cancelled');
 expect(call.mock.calls[1][1][0].input).toEqual({cancelled:true});
});

test('不支持的图源静默跳过，其他故障向调用方报告',async()=>{
 expect(await autoCloudOnLocalFavorite(true,false,async()=>{throw new FavoriteUnsupportedError('不支持');})).toBeNull();
 const plugin={call:jest.fn().mockRejectedValue(new Error('target is not function: startFavoriteAction'))};
 expect(await autoCloudOnLocalFavorite(true,false,()=>runFavoriteWorkflow({plugin,comicId:'comic',currentFavorite:false,action:'add',allowLegacy:false,prompt:async()=>null}))).toBeNull();
 expect(plugin.call).toHaveBeenCalledTimes(1);
 await expect(autoCloudOnLocalFavorite(true,false,async()=>{throw new Error('网络失败');})).rejects.toThrow('网络失败');
});
