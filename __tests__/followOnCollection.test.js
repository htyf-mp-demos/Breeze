import {followOnCollection} from '../src/reader/followOnCollection';
const input={source:'source',comicId:'comic',title:'漫画',description:'',cover:{},creator:{},titleMeta:[],metadata:[],chapterCount:3,latestTitle:'第 3 话'};
test('只有开启且收藏成功才新增追更，已有追更不覆盖基线',()=>{
 const store={get:jest.fn(),add:jest.fn()};
 expect(followOnCollection(store,false,true,input)).toBe('skipped');
 expect(followOnCollection(store,true,false,input)).toBe('skipped');
 expect(store.get).not.toHaveBeenCalled();
 store.get.mockReturnValueOnce({lastChapterCount:1,hasUpdate:true});
 expect(followOnCollection(store,true,true,input)).toBe('existing');expect(store.add).not.toHaveBeenCalled();
 store.get.mockReturnValueOnce(null);expect(followOnCollection(store,true,true,input)).toBe('added');expect(store.add).toHaveBeenCalledWith(input);
});
test('追更存储失败传回调用方，便于提示而不回滚已完成收藏',()=>{
 const store={get:()=>null,add:()=>{throw Error('存储失败');}};
 expect(()=>followOnCollection(store,true,true,input)).toThrow('存储失败');
});
