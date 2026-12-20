/** 只有章节确实不存在才视为到达末尾；图源不可用应允许用户稍后重试。 */
export function streamChapterAvailable(options:{chapterExists:boolean;runtimeReady:boolean}):boolean {
 if(!options.chapterExists)return false;
 if(!options.runtimeReady)throw new Error('图源暂不可用，请稍后重试');
 return true;
}
