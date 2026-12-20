import {toggleDetailLike} from '../src/reader/detailLike';
test('点赞发送漫画和当前状态，采用图源返回的状态',async()=>{const plugin={call:jest.fn(async()=>({liked:true}))};await expect(toggleDetailLike(plugin,'comic',false)).resolves.toBe(true);expect(plugin.call).toHaveBeenCalledWith('toggleLike',[{comicId:'comic',currentLiked:false,extern:{}}]);});
test('无效响应或请求失败不伪造点赞状态',async()=>{await expect(toggleDetailLike({call:async()=>({liked:'true'})},'comic',false)).rejects.toThrow('有效的点赞状态');await expect(toggleDetailLike({call:async()=>{throw Error('network');}},'comic',true)).rejects.toThrow('network');});
