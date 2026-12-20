import {ChapterPrefetch,chapterBoundaryStatus} from '../src/reader/chapterPrefetch';
import {streamChapterAvailable} from '../src/reader/streamChapterAvailability';
import {fetchReadSnapshot} from '../src/reader/readSnapshot';

test('预取请求失败后边界允许重试，重试成功返回可阅读的章节',async()=>{
 const chapters=[{id:'two',order:2,requestId:'remote-two',storageId:'folder-two',extern:{token:'chapter-token'}}];
 const plugin={call:jest.fn().mockRejectedValueOnce(new Error('network unavailable')).mockResolvedValue({data:{chapter:{name:'第二章',pages:[{id:'page-1',path:'/1.jpg',url:'https://example.test'}]}}})};
 const cache=new ChapterPrefetch(4,snapshot=>snapshot.docs.length>0);
 const load=()=>{if(!streamChapterAvailable({chapterExists:!!chapters[0],runtimeReady:true}))return null;return cache.get('two',()=>fetchReadSnapshot(plugin,{comicId:'comic',order:2,chapters,selectedChapterId:'two',requestId:'',logicalKey:'',storageChapterId:'',chapterExtern:{},hashChapterId:()=>{throw Error('已有存储标识');}}));};
 await expect(load()).rejects.toThrow('network unavailable');
 expect(chapterBoundaryStatus('next','',cache.status('two'))).toBe('error');
 const result=await load();
 expect(chapterBoundaryStatus('next','',cache.status('two'))).toBe('ready');
 expect(result).toMatchObject({epId:'two',epName:'第二章',docs:[{path:'/1.jpg',storageChapterId:'folder-two'}]});
 expect(plugin.call).toHaveBeenCalledTimes(2);
 expect(plugin.call.mock.calls[1][1][0]).toMatchObject({comicId:'comic',chapterId:'remote-two',extern:{token:'chapter-token',order:2}});
});
