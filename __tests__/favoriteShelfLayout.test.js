jest.mock('../src/reader/ShelfEmpty',()=>({ShelfEmpty:()=>null}));
jest.mock('../src/reader/ShelfMotion',()=>({ShelfMotion:({children})=>children}));
jest.mock('../src/reader/ShelfFolderMenu',()=>({ShelfFolderMenu:props=>require('react').createElement('ShelfFolderMenu',props)}));
import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {FavoriteShelfView} from '../src/reader/FavoriteShelfView';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {FlatList:c('FlatList'),Pressable:c('Pressable'),ScrollView:c('ScrollView'),Text:c('Text'),TextInput:c('TextInput'),View:c('View'),Modal:c('Modal')};});
jest.mock('@htyf-mp/js-sdk',()=>({__esModule:true,default:{showModal:jest.fn()}}));
jest.mock('../src/reader/FavoriteFolderCard',()=>({FavoriteFolderCard:props=>require('react').createElement('Pressable',props)}));
global.IS_REACT_ACT_ENVIRONMENT=true;
test('收藏列表保持网格布局，长按显示操作，多选仍可选择漫画',async()=>{
 const item={source:'s',comicId:'id',title:'漫画',cover:{},metadata:[],createdAt:'2026-01-01',updatedAt:'2026-01-01'};
 const store={children:()=>[],allLinks:()=>[]},onOpen=jest.fn(),renderComic=jest.fn((comic,onPress,onLongPress,width,selected)=>React.createElement('Card',{onPress,onLongPress,width,selected}));let tree;
 await act(async()=>{tree=TestRenderer.create(<FavoriteShelfView store={store} items={[item]} path={[]} onPath={()=>{}} onOpen={onOpen} onError={()=>{}} onRemoved={()=>{}} renderComic={renderComic} columns={3} cardWidth={100} detailLayout={false} lastRead={()=>undefined} sourceOptions={[]} sourceFilter={new Set()} setSourceFilter={()=>{}}/>);});
 let list=tree.root.findByType('FlatList');expect(list.props.numColumns).toBe(3);
 let card;await act(async()=>{card=TestRenderer.create(list.props.renderItem({item:list.props.data[0],index:0}));});
 await act(async()=>card.root.findByType('Card').props.onPress());expect(onOpen).toHaveBeenCalledWith(item);
 await act(async()=>card.root.findByType('Card').props.onLongPress());list=tree.root.findByType('FlatList');await act(async()=>card.update(list.props.renderItem({item:list.props.data[0],index:0})));
 expect(card.root.findAllByType('Text').some(node=>node.props.children==='复制')).toBe(true);
 const multi=tree.root.findAllByType('Pressable').find(node=>node.findAllByType('Text').some(text=>text.props.children==='多选'));
 await act(async()=>multi.props.onPress());list=tree.root.findByType('FlatList');await act(async()=>card.update(list.props.renderItem({item:list.props.data[0],index:0})));
 await act(async()=>card.root.findByType('Card').props.onPress());list=tree.root.findByType('FlatList');await act(async()=>card.update(list.props.renderItem({item:list.props.data[0],index:0})));
 expect(card.root.findByType('Card').props.selected).toBe(true);expect(onOpen).toHaveBeenCalledTimes(1);
 await act(async()=>{card.unmount();tree.unmount();});
});

test('收藏夹和漫画混排，长按收藏夹提供操作',async()=>{
 const folder={syncId:'folder',name:'测试夹'},item={source:'s',comicId:'id',title:'漫画',cover:{},metadata:[],createdAt:'2026-01-01',updatedAt:'2026-01-01'};
 const store={children:()=>[folder],allLinks:()=>[]},onPath=jest.fn();let tree,cell;
 await act(async()=>{tree=TestRenderer.create(<FavoriteShelfView store={store} items={[item]} path={[]} onPath={onPath} onOpen={()=>{}} onError={()=>{}} onRemoved={()=>{}} renderComic={()=>null} columns={3} cardWidth={100} detailLayout={false} lastRead={()=>undefined} sourceOptions={[]} sourceFilter={new Set()} setSourceFilter={()=>{}}/>);});
 let list=tree.root.findByType('FlatList');expect(list.props.data.map(entry=>entry.kind)).toEqual(['folder','comic']);
 await act(async()=>{cell=TestRenderer.create(list.props.renderItem({item:list.props.data[0],index:0}));});
 await act(async()=>cell.root.findByType('Pressable').props.onPress());expect(onPath).toHaveBeenCalledWith([{id:'folder',name:'测试夹'}]);
 await act(async()=>cell.root.findByType('Pressable').props.onLongPress());list=tree.root.findByType('FlatList');await act(async()=>cell.update(list.props.renderItem({item:list.props.data[0],index:0})));
 expect(cell.root.findAllByType('Text').some(node=>node.props.children==='重命名')).toBe(true);
 await act(async()=>{cell.unmount();tree.unmount();});
});

test('收藏查询由外层保存，进入详情后重建列表仍保留关键词和排序',async()=>{
 const items=[{source:'s',comicId:'1',title:'漫画甲',createdAt:'2026-01-01T00:00:00Z'}, {source:'s',comicId:'2',title:'漫画乙',createdAt:'2026-01-02T00:00:00Z'}],store={children:()=>[],allLinks:()=>[]};let query={keyword:'',sort:'dd'},tree;
 const view=()=> <FavoriteShelfView store={store} items={items} path={[]} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} onRemoved={()=>{}} renderComic={()=>null} columns={1} cardWidth={300} detailLayout lastRead={()=>undefined} sourceOptions={[{id:'s',name:'测试源'}]} sourceFilter={new Set(['s'])} setSourceFilter={()=>{}} queryState={query} onQueryState={value=>{query=value;}}/>;
 await act(async()=>{tree=TestRenderer.create(view());});await act(async()=>tree.root.findAllByType('TextInput').find(x=>x.props.accessibilityLabel==='搜索收藏').props.onChangeText('漫画'));await act(async()=>tree.update(view()));
 const press=async label=>{const button=tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label||node.findAllByType('Text').some(text=>text.props.children===label));await act(async()=>button.props.onPress());};await press('筛选');await press('时间(早→晚)');await press('应用');expect(query).toEqual({keyword:'漫画',sort:'da'});await act(async()=>{tree.unmount();tree=TestRenderer.create(view());});expect(tree.root.findAllByType('TextInput').find(x=>x.props.accessibilityLabel==='搜索收藏').props.value).toBe('漫画');expect(tree.root.findByType('FlatList').props.data.map(x=>x.item.comicId)).toEqual(['1','2']);await press('筛选');expect(tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel==='时间(早→晚)').props.accessibilityState.checked).toBe(true);await act(async()=>tree.unmount());
});

test('收藏筛选草稿取消不生效，应用后图源与排序共同生效',async()=>{
 const items=[{source:'a',comicId:'1',title:'甲',createdAt:'2026-01-01T00:00:00Z'},{source:'b',comicId:'2',title:'乙',createdAt:'2026-01-02T00:00:00Z'}],store={children:()=>[],allLinks:()=>[]};let tree,filter=new Set(['a','b']);
 const view=()=> <FavoriteShelfView store={store} items={items} path={[]} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} onRemoved={()=>{}} renderComic={()=>null} columns={1} cardWidth={300} detailLayout lastRead={()=>undefined} sourceOptions={[{id:'a',name:'甲源'},{id:'b',name:'乙源'}]} sourceFilter={filter} setSourceFilter={next=>{filter=next;}}/>;
 const press=async label=>{const button=tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label||node.findAllByType('Text').some(text=>text.props.children===label));await act(async()=>button.props.onPress());};
 await act(async()=>{tree=TestRenderer.create(view());});await press('筛选');await press('图源 乙源');await press('时间(早→晚)');await press('取消');expect([...filter]).toEqual(['a','b']);expect(tree.root.findByType('FlatList').props.data).toHaveLength(2);
 await press('筛选');await press('图源 乙源');await press('时间(早→晚)');await press('应用');expect([...filter]).toEqual(['a']);await act(async()=>tree.update(view()));expect(tree.root.findByType('FlatList').props.data.map(x=>x.item.title)).toEqual(['甲']);await press('筛选');expect(tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel==='时间(早→晚)').props.accessibilityState.checked).toBe(true);await act(async()=>tree.unmount());
});
test('书架收藏菜单在当前目录创建文件夹并可进入多选',async()=>{const store={children:()=>[],allLinks:()=>[],create:jest.fn()};let tree;await act(async()=>{tree=TestRenderer.create(<FavoriteShelfView headerControls store={store} items={[]} path={[{id:'folder',name:'目录'}]} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} onRemoved={()=>{}} renderComic={()=>null} columns={3} cardWidth={100} detailLayout={false} lastRead={()=>undefined} sourceOptions={[]} sourceFilter={new Set()} setSourceFilter={()=>{}}/>);});await act(async()=>tree.root.findByType('ShelfFolderMenu').props.onCreate('新目录'));expect(store.create).toHaveBeenCalledWith('favorite','folder','新目录');await act(async()=>tree.root.findByType('ShelfFolderMenu').props.onMulti());expect(tree.root.findAllByType('Text').some(x=>x.props.children==='退出多选')).toBe(true);await act(async()=>tree.unmount());});
