jest.mock('../src/reader/ShelfEmpty',()=>({ShelfEmpty:()=>null}));
jest.mock('../src/reader/ShelfMotion',()=>({ShelfMotion:({children})=>children}));
jest.mock('../src/reader/ShelfFolderMenu',()=>({ShelfFolderMenu:props=>require('react').createElement('ShelfFolderMenu',props)}));
import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {DownloadShelfView} from '../src/reader/DownloadShelfView';
const mockConfirm=jest.fn();
jest.mock('../src/ui/InTreeOverlay',()=>({useConfirmDialog:()=>mockConfirm}));
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {FlatList:c('FlatList'),Pressable:c('Pressable'),Text:c('Text'),TextInput:c('TextInput'),View:c('View')};});
jest.mock('../src/reader/FavoriteFolderCard',()=>({FavoriteFolderCard:props=>require('react').createElement('Pressable',props)}));
global.IS_REACT_ACT_ENVIRONMENT=true;
test('下载书库显示旧记录并将漫画移动到目标文件夹',async()=>{
 const folder={syncId:'f',name:'目录'},item={source:'s',comicId:'id',title:'漫画',updatedAt:'2026-01-01T00:00:00Z',chapters:[]};
 const store={children:jest.fn((_type,parent)=>parent?[]:[folder]),allLinks:()=>[],moveComic:jest.fn()},onPath=jest.fn(),renderComic=jest.fn((comic,onPress,onLongPress)=>React.createElement('Card',{onPress,onLongPress}));let tree,cell;
 const view=path=><DownloadShelfView store={store} items={[item]} path={path} onPath={onPath} onOpen={()=>{}} onError={()=>{}} renderComic={renderComic} lastRead={()=>undefined} columns={1} cardWidth={370} detailLayout/>;
 await act(async()=>{tree=TestRenderer.create(view([]));});let list=tree.root.findByType('FlatList');expect(list.props.data.map(x=>x.kind)).toEqual(['folder','comic']);
 await act(async()=>{cell=TestRenderer.create(list.props.renderItem({item:list.props.data[1],index:1}));});await act(async()=>cell.root.findByType('Card').props.onLongPress());list=tree.root.findByType('FlatList');await act(async()=>cell.update(list.props.renderItem({item:list.props.data[1],index:1})));
 const action=cell.root.findAllByType('Pressable').find(node=>node.findAllByType('Text').some(text=>text.props.children==='移动'));await act(async()=>action.props.onPress());await act(async()=>tree.update(view([{id:'f',name:'目录'}])));
 const move=tree.root.findAllByType('Pressable').find(node=>node.findAllByType('Text').some(text=>text.props.children==='移动到此'));await act(async()=>move.props.onPress());
 expect(store.moveComic).toHaveBeenCalledWith('download',null,'f','s:id');await act(async()=>{cell.unmount();tree.unmount();});
});

test('下载书库可复制漫画到目标目录',async()=>{
 const folder={syncId:'f',name:'目录'},item={source:'s',comicId:'id',title:'漫画',updatedAt:'2026-01-01T00:00:00Z',chapters:[]};
 const store={children:(_type,parent)=>parent?[]:[folder],allLinks:()=>[],copyDownload:jest.fn()},renderComic=(comic,onPress,onLongPress)=>React.createElement('Card',{onPress,onLongPress});let tree,cell;
 const view=path=><DownloadShelfView store={store} items={[item]} path={path} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} renderComic={renderComic} lastRead={()=>undefined} columns={1} cardWidth={370} detailLayout/>;
 await act(async()=>{tree=TestRenderer.create(view([]));});let list=tree.root.findByType('FlatList');await act(async()=>{cell=TestRenderer.create(list.props.renderItem({item:list.props.data[1],index:1}));});
 await act(async()=>cell.root.findByType('Card').props.onLongPress());list=tree.root.findByType('FlatList');await act(async()=>cell.update(list.props.renderItem({item:list.props.data[1],index:1})));
 const copy=cell.root.findAllByType('Pressable').find(node=>node.findAllByType('Text').some(text=>text.props.children==='复制'));await act(async()=>copy.props.onPress());
 await act(async()=>tree.update(view([{id:'f',name:'目录'}])));const target=tree.root.findAllByType('Pressable').find(node=>node.findAllByType('Text').some(text=>text.props.children==='复制到此'));await act(async()=>target.props.onPress());
 expect(store.copyDownload).toHaveBeenCalledWith(null,'f','s:id');await act(async()=>{cell.unmount();tree.unmount();});
});

test('多选下载后可选择目标目录进行批量复制',async()=>{
 const folder={syncId:'f',name:'目录'},item={source:'s',comicId:'id',title:'漫画',updatedAt:'2026-01-01T00:00:00Z',chapters:[]};
 const store={children:(_type,parent)=>parent?[]:[folder],allLinks:()=>[],validateFolderTransfers:jest.fn(),copyDownload:jest.fn()},renderComic=(comic,onPress,onLongPress,width,selected)=>React.createElement('Card',{onPress,onLongPress,selected});let tree,cell;
 const view=path=><DownloadShelfView store={store} items={[item]} path={path} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} renderComic={renderComic} lastRead={()=>undefined} columns={1} cardWidth={370} detailLayout/>;
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(x=>x.findAllByType('Text').some(t=>t.props.children===label));if(!node)throw Error(`缺少 ${label}`);await act(async()=>node.props.onPress());};
 await act(async()=>{tree=TestRenderer.create(view([]));});await press('多选');let list=tree.root.findByType('FlatList');await act(async()=>{cell=TestRenderer.create(list.props.renderItem({item:list.props.data[1],index:1}));});
 await act(async()=>cell.root.findByType('Card').props.onPress());await press('复制已选 1');await act(async()=>tree.update(view([{id:'f',name:'目录'}])));await press('选为目标');await press('复制到 1 处');
 expect(store.copyDownload).toHaveBeenCalledWith(null,'f','s:id');await act(async()=>{cell.unmount();tree.unmount();});
});

test('外部持有搜索和筛选状态时，离开后重建书库仍保留查询',async()=>{
 const store={children:()=>[],allLinks:()=>[]},items=[{source:'a',comicId:'1',title:'测试甲',updatedAt:'2026-01-01T00:00:00Z',chapters:[]},{source:'b',comicId:'2',title:'测试乙',updatedAt:'2026-01-02T00:00:00Z',chapters:[]}];
 let query={keyword:'测试',sort:'va',sources:['a']},tree;
 const view=()=> <DownloadShelfView store={store} items={items} path={[]} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} renderComic={()=>null} lastRead={()=>undefined} columns={1} cardWidth={370} detailLayout queryState={query} onQueryState={value=>{query=value;}}/>;
 await act(async()=>{tree=TestRenderer.create(view());});expect(tree.root.findByType('FlatList').props.data.map(entry=>entry.item.comicId)).toEqual(['1']);
 await act(async()=>tree.root.findAllByType('TextInput').find(node=>node.props.accessibilityLabel==='搜索下载').props.onChangeText('甲'));expect(query).toEqual({keyword:'甲',sort:'va',sources:['a']});
 await act(async()=>tree.unmount());await act(async()=>{tree=TestRenderer.create(view());});
 expect(tree.root.findAllByType('TextInput').find(node=>node.props.accessibilityLabel==='搜索下载').props.value).toBe('甲');expect(tree.root.findByType('FlatList').props.data.map(entry=>entry.item.comicId)).toEqual(['1']);await act(async()=>tree.unmount());
});

test('批量删除需要确认并提交当前目录中的选择',async()=>{
 const item={source:'s',comicId:'id',title:'漫画',updatedAt:'2026-01-01T00:00:00Z',chapters:[]},store={children:()=>[],allLinks:()=>[]},remove=jest.fn(async()=>{});let tree,cell;
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(x=>x.findAllByType('Text').some(t=>t.props.children===label));await act(async()=>node.props.onPress());};
 await act(async()=>{tree=TestRenderer.create(<DownloadShelfView store={store} items={[item]} path={[]} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} onDelete={remove} renderComic={(comic,onPress)=>React.createElement('Card',{onPress})} lastRead={()=>undefined} columns={1} cardWidth={370} detailLayout/>);});
 await press('多选');const list=tree.root.findByType('FlatList');await act(async()=>{cell=TestRenderer.create(list.props.renderItem({item:list.props.data[0],index:0}));});await act(async()=>cell.root.findByType('Card').props.onPress());
 await press('删除已选');expect(remove).not.toHaveBeenCalled();const dialog=mockConfirm.mock.calls.at(-1)[0];await act(async()=>{dialog.onConfirm();await Promise.resolve();});
 expect(remove).toHaveBeenCalledWith({from:null,folderIds:[],comics:[{source:'s',comicId:'id'}]});await act(async()=>{cell.unmount();tree.unmount();});
});
test('下载菜单在当前目录创建文件夹并可进入多选',async()=>{const store={children:()=>[],allLinks:()=>[],create:jest.fn()};let tree;await act(async()=>{tree=TestRenderer.create(<DownloadShelfView headerControls store={store} items={[]} path={[{id:'folder',name:'目录'}]} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} renderComic={()=>null} lastRead={()=>undefined} columns={1} cardWidth={300} detailLayout={false}/>);});await act(async()=>tree.root.findByType('ShelfFolderMenu').props.onCreate('新目录'));expect(store.create).toHaveBeenCalledWith('download','folder','新目录');await act(async()=>tree.root.findByType('ShelfFolderMenu').props.onMulti());expect(tree.root.findAllByType('Text').some(x=>x.props.children==='退出多选')).toBe(true);await act(async()=>tree.unmount());});

test('多选漫画传给 ZIP 导出',async()=>{
 const item={source:'s',comicId:'id',title:'漫画',updatedAt:'2026-01-01T00:00:00Z',chapters:[]},store={children:()=>[],allLinks:()=>[]},remove=jest.fn(async()=>({saved:1,failed:0,cancelled:false}));let tree,cell;
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(x=>x.findAllByType('Text').some(t=>t.props.children===label));await act(async()=>node.props.onPress());};
 await act(async()=>{tree=TestRenderer.create(<DownloadShelfView store={store} items={[item]} path={[]} onPath={()=>{}} onOpen={()=>{}} onError={()=>{}} onExport={remove} renderComic={(comic,onPress)=>React.createElement('Card',{onPress})} lastRead={()=>undefined} columns={1} cardWidth={370} detailLayout/>);});
 await press('多选');const list=tree.root.findByType('FlatList');await act(async()=>{cell=TestRenderer.create(list.props.renderItem({item:list.props.data[0],index:0}));});await act(async()=>cell.root.findByType('Card').props.onPress());
 await press('导出 ZIP');expect(remove).toHaveBeenCalledWith([item]);await act(async()=>{cell.unmount();tree.unmount();});});

test('导出所选文件夹包含后代，重复链接只导出一次，忽略已删除的链接', async () => {
 const items = ['1','2','3'].map(comicId => ({source:'s',comicId,title:comicId,updatedAt:'2026-01-01T00:00:00Z',chapters:[]}));
 const store = {
   children:(_,parent)=> parent===null?[{syncId:'p',name:'父'}]:parent==='p'?[{syncId:'q',name:'子'}]:[],
   allLinks:()=>[['p','1'],['q','1'],['q','2'],['q','3'],['other','3']].map(([folderSyncId,id])=>({typeData:'download',folderSyncId,comicUniqueKey:'s:'+id,deletedAt:id==='3'&&folderSyncId==='q'?1:null,createdAt:1})),
 };
 const save=jest.fn(async()=>({saved:2,failed:0,cancelled:false}));
 let tree;
 await act(async()=>{tree=TestRenderer.create(<DownloadShelfView displayMode="tree" store={store} items={items} path={[]} onPath={()=>{}} onOpen={()=>{}} onError={e=>{throw Error(e)}} onExport={save} renderComic={()=>null} lastRead={()=>undefined} columns={1} cardWidth={370} detailLayout/>);});
 for(const label of ['多选','全选','导出 ZIP']){
   const button=tree.root.findAllByType('Pressable').find(x=>x.findAllByType('Text').some(t=>t.props.children===label));
   await act(async()=>button.props.onPress());
 }
 expect(save).toHaveBeenCalledWith(items.slice(0,2));
 await act(async()=>tree.unmount());
});
