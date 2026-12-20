import {streamChapterAvailable} from '../src/reader/streamChapterAvailability';
test('只有目录确实无后续章节时才视为读到末尾',()=>{expect(streamChapterAvailable({chapterExists:false,runtimeReady:false})).toBe(false);expect(streamChapterAvailable({chapterExists:true,runtimeReady:true})).toBe(true);expect(()=>streamChapterAvailable({chapterExists:true,runtimeReady:false})).toThrow('图源暂不可用');});
