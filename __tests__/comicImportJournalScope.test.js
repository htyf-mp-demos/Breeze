import {validateComicImportJournalScope} from '../src/reader/comicImportJournalScope';
const identity={source:'s',comicId:'c'},targets=['/download/f_1/f_2','/download/jm/f_1/f_2'],token='12345678-1234-1234-1234-123456789abc';
const record=()=>({source:'s',comicId:'c',before:null,after:JSON.stringify({...identity,chapters:[]}),directories:targets.map(target=>({target,incoming:`${target}.import-${token}.incoming`,backup:`${target}.import-${token}.backup`,existed:false}))});
test('仅接受重新计算的全部目录和同一事务临时路径',()=>{expect(validateComicImportJournalScope(record(),identity,targets)).toEqual(record());});
test('拒绝外部目录、目录重复和路径伪装',()=>{for(const change of [r=>r.directories[0].target='/other/file',r=>r.directories[1]=r.directories[0],r=>r.directories[0].backup='/other/file',r=>r.directories[0].incoming+='/child',r=>r.directories.pop()]){const r=record();change(r);expect(()=>validateComicImportJournalScope(r,identity,targets)).toThrow();}});
test('拒绝不同漫画身份或更改后的记录',()=>{for(const change of [r=>r.source='other',r=>r.after=JSON.stringify({source:'s',comicId:'other'}),r=>r.after='{']){const r=record();change(r);expect(()=>validateComicImportJournalScope(r,identity,targets)).toThrow();}});
