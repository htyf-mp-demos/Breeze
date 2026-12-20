import type {ComicPluginRuntime} from '../plugin/unifiedComicPlugin';
/** 按源端 toggleLike 协议提交，只有明确的布尔状态才更新界面。 */
export async function toggleDetailLike(plugin:ComicPluginRuntime,comicId:string,currentLiked:boolean):Promise<boolean>{
 const response=await plugin.call('toggleLike',[{comicId,currentLiked,extern:{}}]);
 if(!response||typeof response!=='object'||Array.isArray(response)||typeof (response as Record<string,unknown>).liked!=='boolean')throw new Error('图源未返回有效的点赞状态');
 return (response as {liked:boolean}).liked;
}
