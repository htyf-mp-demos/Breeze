import {findDownloadedChapterForReading} from '../src/reader/offlineLibrary';
const saved=(id,requestId,order)=>({chapter:{id,requestId,order,name:id,groupTitle:'',extern:{}},snapshot:{docs:[]}});
test('继续阅读可使用请求 ID 复用旧逻辑 ID 下载；普通章节点击保持原规则',()=>{
 const record={source:'test',chapters:[saved('old-id','remote-id',2)]};const chapter={id:'new-id',requestId:'remote-id',order:2};
 expect(findDownloadedChapterForReading(record,chapter,false)).toBe(-1);
 expect(findDownloadedChapterForReading(record,chapter,false,true)).toBe(0);
});
test('优先使用逻辑 ID 匹配，不能因请求 ID 覆盖先前找到的章节',()=>{
 const record={source:'test',chapters:[saved('remote-id','x',1),saved('new-id','y',2)]};const chapter={id:'new-id',requestId:'remote-id',order:2};
 expect(findDownloadedChapterForReading(record,chapter,false,true)).toBe(1);
});
test('旧版 JM 下载不因请求 ID 回退而绕过重新下载',()=>{
 const source='bf99008d-010b-4f17-ac7c-61a9b57dc3d9',record={source,chapters:[saved('old','remote',1)]};
 expect(findDownloadedChapterForReading(record,{id:'new',requestId:'remote',order:1},true,true)).toBe(-1);
});
