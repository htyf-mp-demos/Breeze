import {planDownloadShelfDeletion} from '../src/reader/downloadShelfDeletePlan';
const folder=(syncId,parentSyncId,deletedAt=null)=>({syncId,parentSyncId,typeData:'download',deletedAt});
const link=(id,folderSyncId,comicUniqueKey)=>({uniqueKey:id,folderSyncId,comicUniqueKey,typeData:'download',deletedAt:null});
const item=id=>({source:'s',comicId:id,title:id,updatedAt:'2026-01-01T00:00:00Z',chapters:[]});

test('删除文件夹子树仅将失去最后引用的下载标为待清理',()=>{
 const folders=[folder('a',null),folder('child','a'),folder('deleted','child',1),folder('nested','deleted')];
 const links=[link('a1','a','s:shared'),link('root',null,'s:shared'),link('child1','child','s:orphan'),link('nested1','nested','s:orphan')];
 const plan=planDownloadShelfDeletion(folders,links,[item('shared'),item('orphan')],{folderIds:['a'],comics:[],from:null});
 expect(plan.folderIds).toEqual(['a','child','deleted','nested']);expect(plan.linkKeys).toEqual(['a1','child1','nested1']);expect(plan.orphanComics).toEqual([{source:'s',comicId:'orphan'}]);
 expect(links).toHaveLength(4);expect(folders[0].deletedAt).toBeNull();
});
test('删除旧版隐式根目录漫画和显式根链接，保留其他目录引用',()=>{
 const plan=planDownloadShelfDeletion([folder('a',null)],[link('root',null,'s:shared'),link('child','a','s:shared')],[item('shared'),item('legacy')],{folderIds:[],comics:[{source:'s',comicId:'shared'},{source:'s',comicId:'legacy'}],from:null});
 expect(plan.linkKeys).toEqual(['root']);expect(plan.orphanComics).toEqual([{source:'s',comicId:'legacy'}]);
});
test('拒绝不属于当前目录的文件夹或漫画，不产生删除计划',()=>{
 const folders=[folder('a',null),folder('b','a')],links=[link('child','a','s:comic')],items=[item('comic')];
 expect(()=>planDownloadShelfDeletion(folders,links,items,{folderIds:['b'],comics:[],from:null})).toThrow('所选文件夹不在当前目录');
 expect(()=>planDownloadShelfDeletion(folders,links,items,{folderIds:[],comics:[{source:'s',comicId:'comic'}],from:null})).toThrow('所选下载不在当前目录');
});
