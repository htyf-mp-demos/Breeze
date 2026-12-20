jest.mock('../src/reader/ShelfEmpty',()=>({ShelfEmpty:()=>null}));
jest.mock('../src/reader/ShelfFolderMenu',()=>({ShelfFolderMenu:()=>null}));
import {availableShelfSourceIds,downloadShelfSourceOptions,reconcileShelfSourceChange} from '../src/reader/shelfSourceFilter';
import {initialDownloadShelfQuery} from '../src/reader/DownloadShelfView';
jest.mock('react-native',()=>({FlatList:'FlatList',Pressable:'Pressable',Text:'Text',TextInput:'TextInput',View:'View'}));
jest.mock('../src/reader/FavoriteFolderCard',()=>({FavoriteFolderCard:()=>null}));
jest.mock('../src/reader/DownloadShelfFilterDialog',()=>({DownloadShelfFilterDialog:()=>null}));
jest.mock('@htyf-mp/js-sdk',()=>({__esModule:true,default:{}}));

test('内置与自定义图源按启用状态确定可筛选来源',()=>{
 const available=availableShelfSourceIds(['builtin-a','builtin-b'],[{id:'builtin-a',enabled:false},{id:'custom',enabled:true},{id:'disabled',enabled:false}]);
 expect(available).toEqual(['builtin-b','custom']);expect(initialDownloadShelfQuery(available)).toEqual({keyword:'',sort:'dd',sources:['builtin-b','custom']});
});
test('图源增减同步筛选，空结果回退全部，未变更时保留空选择',()=>{
 expect(reconcileShelfSourceChange(['a'],['a','b'],['b','c'])).toEqual(['c']);
 expect(reconcileShelfSourceChange(['a'],['a','b'],['b'])).toEqual(['b']);
 expect(reconcileShelfSourceChange([],['a','b'],['b','a'])).toEqual([]);
 expect(reconcileShelfSourceChange([],['a'],[])).toEqual([]);
 expect(reconcileShelfSourceChange([],[],['a','b'])).toEqual(['a','b']);
});


test('下载筛选保留停用或卸载但有下载的来源，并保留其他来源的筛选',()=>{
 const installed=[{id:'a',name:'源 A',enabled:false},{id:'b',name:'源 B',enabled:true},{id:'unused',name:'无下载',enabled:false}];
 const options=downloadShelfSourceOptions(installed,[{source:'a'},{source:'removed'},{source:'a'}]);
 expect(options).toEqual([{id:'a',name:'源 A'},{id:'b',name:'源 B'},{id:'removed',name:'removed'}]);
 expect(reconcileShelfSourceChange(['a'],['a','b'],options.map(item=>item.id))).toEqual(['a','removed']);
 expect(downloadShelfSourceOptions(installed,[])).toEqual([{id:'b',name:'源 B'}]);
});
