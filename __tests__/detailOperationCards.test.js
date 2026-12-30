import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {DetailChapterRow,DetailOperationCards,DetailReadCard} from '../src/reader/DetailOperationCards';
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {ActivityIndicator:c('ActivityIndicator'),Pressable:c('Pressable'),Text:c('Text'),View:c('View')};});
jest.mock('react-native-svg',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path'),Circle:c('Circle')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('详情操作、续读及章节在深色主题下使用深色卡片和浅色文字',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(<DetailOperationCards dark favorite={false} cloudFavorite={false} following={false} liked={false} likeCount={0} commentsCount={0} busy={false} onFavorite={()=>{}} onCloudFavorite={()=>{}} onFollow={()=>{}} onLike={()=>{}} onComments={()=>{}}/>);});
 const favorite=tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='收藏');expect(favorite.props.style.backgroundColor).toBe('#211f26');expect(favorite.findByType('Text').props.style.color).toBe('#cac4d0');
 await act(async()=>tree.update(<DetailReadCard dark onPress={()=>{}}/>));expect(tree.root.findByType('Pressable').props.style.backgroundColor).toBe('#211f26');
 await act(async()=>tree.update(<DetailChapterRow dark number={1} title="第一话" selected={false} selecting={false} disabled={false} actionLabel="下载" actionDisabled={false} onOpen={()=>{}} onLongPress={()=>{}} onAction={()=>{}}/>));expect(tree.root.findByType('View').props.style.backgroundColor).toBe('#10131A');expect(tree.root.findAllByType('Text').find(node=>node.props.children==='第一话').props.style.color).toBe('#F1F5F9');await act(async()=>tree.unmount());
});
test('长按本地收藏打开文件夹选择',async()=>{
 const onFavorite=jest.fn(),onFavoriteFolders=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<DetailOperationCards favorite={false} cloudFavorite={false} following={false} liked={false} likeCount={0} commentsCount={0} busy={false} onFavorite={onFavorite} onFavoriteFolders={onFavoriteFolders} onCloudFavorite={()=>{}} onFollow={()=>{}} onLike={()=>{}} onComments={()=>{}}/>);});
 const button=tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='收藏');await act(async()=>button.props.onLongPress());
 expect(onFavoriteFolders).toHaveBeenCalledTimes(1);expect(onFavorite).not.toHaveBeenCalled();await act(async()=>tree.unmount());
});
test('详情操作反映收藏状态且点击调用各自的业务回调',async()=>{
 const onFavorite=jest.fn(),onCloudFavorite=jest.fn(),onFollow=jest.fn(),onLike=jest.fn(),onComments=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<DetailOperationCards favorite cloudFavorite={false} following={false} liked={false} likeCount={5} commentsCount={3} onComments={onComments} onLike={onLike} busy={false} onFavorite={onFavorite} onCloudFavorite={onCloudFavorite} onFollow={onFollow}/>);});
 const buttons=tree.root.findAllByType('Pressable');expect(buttons.map(button=>button.props.accessibilityLabel)).toEqual(['点赞 5','评论 3','收藏','云收藏']);expect(buttons[2].props.accessibilityState.selected).toBe(true);
 await act(async()=>{buttons.forEach(button=>button.props.onPress());});expect(onComments).toHaveBeenCalledTimes(1);expect(onLike).toHaveBeenCalledTimes(1);expect(onFavorite).toHaveBeenCalledTimes(1);expect(onCloudFavorite).toHaveBeenCalledTimes(1);expect(onFollow).not.toHaveBeenCalled();await act(async()=>tree.unmount());
});
test('续读卡显示章节与页码，禁用时阻止交互',async()=>{
 const onPress=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<DetailReadCard history={{chapterTitle:'第二章',pageIndex:4}} onPress={onPress}/>);});const card=tree.root.findByType('Pressable');expect(card.props.accessibilityLabel).toBe('继续阅读 第二章 第 3 页');await act(async()=>card.props.onPress());expect(onPress).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(<DetailReadCard disabled onPress={onPress}/>));expect(tree.root.findByType('Pressable').props.disabled).toBe(true);await act(async()=>tree.unmount());
});

test('章节行保留阅读、长按选择与下载三个独立动作',async()=>{
 const onOpen=jest.fn(),onLongPress=jest.fn(),onAction=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<DetailChapterRow number={2} title="测试章节" selected={false} selecting={false} disabled={false} actionLabel="下载" actionDisabled={false} onOpen={onOpen} onLongPress={onLongPress} onAction={onAction}/>);});
 const buttons=tree.root.findAllByType('Pressable');expect(buttons.map(x=>x.props.accessibilityLabel)).toEqual(['测试章节','下载']);await act(async()=>{buttons[0].props.onPress();buttons[0].props.onLongPress();buttons[1].props.onPress();});expect(onOpen).toHaveBeenCalledTimes(1);expect(onLongPress).toHaveBeenCalledTimes(1);expect(onAction).toHaveBeenCalledTimes(1);
 await act(async()=>tree.update(<DetailChapterRow number={2} title="测试章节" selected selecting disabled={false} actionLabel="下载" actionDisabled={false} onOpen={onOpen} onLongPress={onLongPress} onAction={onAction}/>));expect(tree.root.findAllByType('Pressable')).toHaveLength(1);expect(tree.root.findByType('Pressable').props.accessibilityState.selected).toBe(true);await act(async()=>tree.unmount());
});
test('章节显示位置序号及图源标题，下载状态通过图标和无障碍标签表达',async()=>{
 let tree;const props={number:10,title:'9话',selected:false,selecting:false,disabled:false,actionLabel:'下载',actionDisabled:false,onOpen:()=>{},onLongPress:()=>{},onAction:()=>{}};
 await act(async()=>{tree=TestRenderer.create(<DetailChapterRow {...props}/>);});
 expect(tree.root.findAllByType('Text').map(node=>node.props.children)).toEqual([10,'9话']);expect(tree.root.findAllByType('Pressable')[1].props.accessibilityLabel).toBe('下载');const available=tree.root.findByType('Path').props.d;
 await act(async()=>tree.update(<DetailChapterRow {...props} status="downloaded" actionLabel="删除下载"/>));expect(tree.root.findByType('Path').props.d).not.toBe(available);expect(tree.root.findAllByType('Pressable')[1].props.accessibilityLabel).toBe('删除下载');
 await act(async()=>tree.update(<DetailChapterRow {...props} status="downloading" progress={0.5} actionLabel="取消 1/2"/>));expect(tree.root.findAllByType('Circle')).toHaveLength(2);expect(tree.root.findAllByType('Pressable')[1].props.accessibilityLabel).toBe('取消 1/2');
 await act(async()=>tree.update(<DetailChapterRow {...props} title="  "/>));expect(tree.root.findAllByType('Text').map(node=>node.props.children)).toEqual([10,'10']);await act(async()=>tree.unmount());
});
test('全部隐藏时没有操作区，单独显示时保留图源能力限制',async()=>{
 const props={favorite:false,cloudFavorite:false,liked:false,likeCount:1,commentsCount:3,busy:false,allowComments:false};
 let tree;await act(async()=>{tree=TestRenderer.create(<DetailOperationCards {...props} actions={[]}/>)});
 expect(tree.toJSON()).toBeNull();
 await act(async()=>tree.update(<DetailOperationCards {...props} actions={['Comment']}/>));
 expect(tree.root.findByType('Pressable').props.disabled).toBe(true);
 await act(async()=>tree.unmount());
});

test('已读章节使用次级底色并移除阴影，选择态优先',async()=>{
 let tree;const row=props=><DetailChapterRow number={1} title="一" {...props}/>;
 await act(async()=>{tree=TestRenderer.create(row({}));});
 const surface=()=>tree.root.findByType('View').props.style;
 expect(surface().elevation).toBe(1);
 act(()=>tree.update(row({isRead:true})));
 expect(surface().backgroundColor).toBe('#EDF3FA');expect(surface().elevation).toBeUndefined();
 act(()=>tree.update(row({isRead:true,dark:true})));expect(surface().backgroundColor).toBe('#232B3E');
 act(()=>tree.update(row({isRead:true,dark:true,selected:true})));expect(surface().borderWidth).toBe(1.2);expect(surface().backgroundColor).toBe('#68B5FF29');
 act(()=>tree.unmount());
});
