import {detailHistoryText} from '../src/reader/detailHistoryText';

test('历史卡根据章节 ID 显示序号、页码和本地时间',()=>{
 const history={chapterId:'chapter',chapterTitle:'第二话',pageIndex:8,lastReadAt:new Date(2026,3,5,6,7,8).toISOString()};
 const chapters=[{id:'chapter',order:2,name:'第二话',groupTitle:'',extern:{}}];
 expect(detailHistoryText(history,chapters)).toBe('2-第二话 / 7 / 2026-04-05 06:07:08');
 expect(detailHistoryText({...history,chapterId:'missing'},chapters)).toBe('第二话 / 7 / 2026-04-05 06:07:08');
 expect(detailHistoryText({...history,lastReadAt:'invalid'},chapters)).toBe('2-第二话 / 7');
});
