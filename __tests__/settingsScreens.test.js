import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {AppearanceSettingsScreen,ContentNetworkSettingsScreen,AppBehaviorSettingsScreen,GlobalSettingsScreen} from '../src/settings/SettingsScreens';

const mockValues=new Map();
jest.mock('../src/storage/storage',()=>({breezeStorage:{getString:key=>mockValues.get(key),set:(key,value)=>mockValues.set(key,value)}}));
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {Pressable:c('Pressable'),ScrollView:c('ScrollView'),Switch:c('Switch'),Text:c('Text'),View:c('View'),StatusBar:{setBarStyle:jest.fn()}};});
jest.mock('react-native-safe-area-context',()=>({SafeAreaView:({children,...props})=>require('react').createElement('SafeAreaView',props,children),useSafeAreaInsets:()=>({top:0,bottom:34,left:0,right:0})}));
jest.mock('@gorhom/bottom-sheet',()=>{const React=require('react');return {__esModule:true,default:React.forwardRef(({children},ref)=>React.createElement('BottomSheet',{ref},children)),BottomSheetScrollView:({children,...props})=>React.createElement('BottomSheetScrollView',props,children)};});
jest.mock('../src/ui/InTreeOverlay',()=>({InTreeOverlay:({visible,children})=>visible?children:null}));
jest.mock('../src/ui/SheetBackdrop',()=>({SheetBackdrop:()=>null}));
jest.mock('../src/ui/useSheetDismiss',()=>({useSheetDismiss:onClose=>({sheet:{current:null},close:callback=>{if(callback)callback();else onClose();},onClosed:onClose})}));
global.IS_REACT_ACT_ENVIRONMENT=true;
beforeEach(()=>mockValues.clear());
test('设置分类进入外观、阅读与书架',async()=>{const onAppearance=jest.fn(),onReader=jest.fn(),onContentNetwork=jest.fn(),onBehavior=jest.fn(),onBookshelf=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<GlobalSettingsScreen focused dark={false} mode="system" onBack={()=>{}} onAppearance={onAppearance} onReader={onReader} onContentNetwork={onContentNetwork} onBehavior={onBehavior} onBookshelf={onBookshelf}/>);});const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);await act(async()=>press('外观与显示').props.onPress());await act(async()=>press('阅读设置').props.onPress());await act(async()=>press('内容与网络').props.onPress());await act(async()=>press('应用行为').props.onPress());await act(async()=>press('书架设置').props.onPress());expect(onBehavior).toHaveBeenCalledTimes(1);expect(onContentNetwork).toHaveBeenCalledTimes(1);expect(onAppearance).toHaveBeenCalledTimes(1);expect(onReader).toHaveBeenCalledTimes(1);expect(onBookshelf).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());});
test('外观选项保存并在重新打开时恢复',async()=>{let tree;const render=()=> <AppearanceSettingsScreen focused systemScheme="light" onBack={()=>{}}/>;await act(async()=>{tree=TestRenderer.create(render());});const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label),toggle=label=>tree.root.findAllByType('Switch').find(node=>node.props.accessibilityLabel===label);await act(async()=>press('选择主题模式').props.onPress());await act(async()=>press('深色模式').props.onPress());expect(tree.root.findAllByType('BottomSheet')).toHaveLength(0);await act(async()=>toggle('异形屏适配').props.onValueChange(false));await act(async()=>toggle('详情布局').props.onValueChange(true));await act(async()=>toggle('显示搜索书签').props.onValueChange(false));await act(async()=>tree.unmount());await act(async()=>{tree=TestRenderer.create(render());});expect(press('选择主题模式').props.accessibilityValue.text).toBe('深色模式');expect(toggle('异形屏适配').props.value).toBe(false);expect(toggle('详情布局').props.value).toBe(true);expect(toggle('显示搜索书签').props.value).toBe(false);await act(async()=>tree.unmount());});

test('内容设置保存书签找回页数和下载重试，关闭后重新打开保持',async()=>{
 let tree;const render=()=> <ContentNetworkSettingsScreen focused dark={false} onBack={()=>{}}/>;
 await act(async()=>{tree=TestRenderer.create(render());});
 const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label),toggle=()=>tree.root.findAllByType('Switch').find(node=>node.props.accessibilityLabel==='下载失败后持续重试');
 expect(press('选择向后找回页数').props.accessibilityValue.text).toBe('3');
 await act(async()=>press('选择向后找回页数').props.onPress());expect(press('取消').props.style.paddingBottom).toBe(42);await act(async()=>press('5 页').props.onPress());expect(tree.root.findAllByType('BottomSheet')).toHaveLength(0);
 await act(async()=>toggle().props.onValueChange(false));await act(async()=>tree.unmount());
 await act(async()=>{tree=TestRenderer.create(render());});expect(press('选择向后找回页数').props.accessibilityValue.text).toBe('5');expect(toggle().props.value).toBe(false);
 await act(async()=>tree.unmount());
});

test('应用行为设置持久化左手优化与封面直接阅读',async()=>{
 let tree;const render=()=> <AppBehaviorSettingsScreen focused dark={false} onBack={()=>{}}/>;await act(async()=>{tree=TestRenderer.create(render());});
 const toggle=label=>tree.root.findAllByType('Switch').find(node=>node.props.accessibilityLabel===label);expect(toggle('左手优化').props.value).toBe(false);expect(toggle('点击封面开始阅读').props.value).toBe(false);expect(toggle('收藏自动追更').props.value).toBe(false);expect(toggle('本地收藏自动云收藏').props.value).toBe(false);
 await act(async()=>toggle('收藏自动追更').props.onValueChange(true));await act(async()=>toggle('本地收藏自动云收藏').props.onValueChange(true));await act(async()=>toggle('左手优化').props.onValueChange(true));await act(async()=>toggle('点击封面开始阅读').props.onValueChange(true));await act(async()=>tree.unmount());
 await act(async()=>{tree=TestRenderer.create(render());});expect(toggle('左手优化').props.value).toBe(true);expect(toggle('点击封面开始阅读').props.value).toBe(true);expect(toggle('收藏自动追更').props.value).toBe(true);expect(toggle('本地收藏自动云收藏').props.value).toBe(true);await act(async()=>tree.unmount());
});
