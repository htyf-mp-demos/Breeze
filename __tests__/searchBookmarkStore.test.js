import {SearchBookmarkStore} from '../src/plugin/searchBookmarkStore';

function memory(){const data=new Map();return {getString:key=>data.get(key),set:(key,value)=>data.set(key,value)};}
const entry={source:' source ',keyword:' cat ',extern:{sort:'latest',tags:['a']},anchorComicId:' book ',anchorTitle:'漫画',anchorCover:{url:'cover'},anchorPage:2,anchorIndex:3};
test('按来源、关键词和锚点覆盖书签，保留创建时间并保存完整搜索现场',()=>{
 const storage=memory(),store=new SearchBookmarkStore(storage,()=>100);
 store.add(entry);
 const newer=new SearchBookmarkStore(storage,()=>200);
 newer.add({...entry,extern:{sort:'old'},anchorPage:3,anchorIndex:1});
 const [saved]=newer.list();
 expect(newer.list()).toHaveLength(1);
 expect(saved).toMatchObject({source:'source',keyword:'cat',anchorComicId:'book',extern:{sort:'old'},anchorPage:3,anchorIndex:1,createdAt:100,updatedAt:200});
 newer.add({...entry,source:'another'});
 expect(newer.list()).toHaveLength(2);
 newer.remove(saved.uniqueKey);
 expect(newer.list()).toHaveLength(1);
});
test('存储快照不受外部对象后续修改影响，并拒绝无效锚点',()=>{
 const storage=memory(),store=new SearchBookmarkStore(storage,()=>100),extern={tags:['a']};
 store.add({...entry,extern});extern.tags.push('b');
 expect(store.list()[0].extern).toEqual({tags:['a']});
 expect(()=>store.add({...entry,anchorComicId:' '})).toThrow();
 expect(()=>store.add({...entry,anchorPage:-1})).toThrow();
 expect(store.list()).toHaveLength(1);
});
