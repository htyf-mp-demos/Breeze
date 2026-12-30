import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {EinkSettingsScreen,DetailSettingsScreen,AppearanceSettingsScreen,ContentNetworkSettingsScreen,AppBehaviorSettingsScreen,GlobalSettingsScreen} from '../src/settings/SettingsScreens';

jest.mock('react-native-svg',()=>({__esModule:true,default:'Svg',Path:'Path',Circle:'Circle',Rect:'Rect',Defs:'Defs',Stop:'Stop',LinearGradient:'LinearGradient'}));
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
test('设置分类进入外观、阅读、书架与存储',async()=>{const onStorage=jest.fn(),onAppearance=jest.fn(),onReader=jest.fn(),onContentNetwork=jest.fn(),onBehavior=jest.fn(),onBookshelf=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<GlobalSettingsScreen onStorage={onStorage} focused dark={false} mode="system" onBack={()=>{}} onAppearance={onAppearance} onReader={onReader} onContentNetwork={onContentNetwork} onBehavior={onBehavior} onBookshelf={onBookshelf}/>);});const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label);await act(async()=>press('外观与显示').props.onPress());await act(async()=>press('阅读').props.onPress());await act(async()=>press('内容与网络').props.onPress());await act(async()=>press('应用行为').props.onPress());await act(async()=>press('书架设置').props.onPress());await act(async()=>press('存储').props.onPress());expect(onStorage).toHaveBeenCalledTimes(1);expect(onBehavior).toHaveBeenCalledTimes(1);expect(onContentNetwork).toHaveBeenCalledTimes(1);expect(onAppearance).toHaveBeenCalledTimes(1);expect(onReader).toHaveBeenCalledTimes(1);expect(onBookshelf).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());});
test('外观选项保存并在重新打开时恢复',async()=>{let tree;const render=()=> <AppearanceSettingsScreen focused systemScheme="light" onBack={()=>{}}/>;await act(async()=>{tree=TestRenderer.create(render());});const press=label=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label),toggle=label=>tree.root.findAllByType('Switch').find(node=>node.props.accessibilityLabel===label);await act(async()=>press('选择主题模式').props.onPress());await act(async()=>press('深色模式').props.onPress());expect(tree.root.findAllByType('BottomSheet')).toHaveLength(0);await act(async()=>toggle('异形屏适配').props.onValueChange(false));await act(async()=>toggle('详情布局').props.onValueChange(true));await act(async()=>toggle('显示搜索书签').props.onValueChange(false));expect(toggle('显示搜索订阅').props.value).toBe(true);await act(async()=>toggle('显示搜索订阅').props.onValueChange(false));await act(async()=>tree.unmount());await act(async()=>{tree=TestRenderer.create(render());});expect(press('选择主题模式').props.accessibilityValue.text).toBe('深色模式');expect(toggle('异形屏适配').props.value).toBe(false);expect(toggle('详情布局').props.value).toBe(true);expect(toggle('显示搜索书签').props.value).toBe(false);expect(toggle('显示搜索订阅').props.value).toBe(false);await act(async()=>tree.unmount());});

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

test('外观隐藏两个可选标签后，开屏页仅列出可见项并持久化',async()=>{
 let tree;
 const props={focused:true,dark:false,onBack:jest.fn(),onDetail:jest.fn()};
 await act(async()=>{tree=TestRenderer.create(<AppearanceSettingsScreen {...props}/>)});
 const control=(type,label)=>tree.root.findAllByType(type).find(n=>n.props.accessibilityLabel===label);
 await act(async()=>control('Pressable','漫画详情页').props.onPress());
 expect(props.onDetail).toHaveBeenCalledTimes(1);
 for(const label of ['显示插件首页','显示云收藏'])await act(async()=>control('Switch',label).props.onValueChange(false));
 await act(async()=>tree.update(<AppBehaviorSettingsScreen {...props}/>));
 expect(control('Pressable','开屏页').props.accessibilityValue.text).toBe('书架');
 await act(async()=>control('Pressable','开屏页').props.onPress());
 expect(control('Pressable','首页')).toBeUndefined();expect(control('Pressable','云收藏')).toBeUndefined();
 await act(async()=>control('Pressable','发现').props.onPress());
 expect(mockValues.get('behavior:welcomePageNum')).toBe('3');
 expect(tree.root.findAllByType('BottomSheet')).toHaveLength(0);
 await act(async()=>tree.unmount());
});
test('漫画详情页四个独立开关重进保留',async()=>{
 let tree;const render=()=> <DetailSettingsScreen dark focused locale="zh_CN" onBack={()=>{}}/>;
 await act(async()=>{tree=TestRenderer.create(render())});
 const switches=()=>tree.root.findAllByType('Switch');
 expect(switches().map(n=>n.props.accessibilityLabel)).toEqual(['点赞','评论','本地收藏','云收藏']);
 await act(async()=>switches()[1].props.onValueChange(false));
 await act(async()=>tree.unmount());await act(async()=>{tree=TestRenderer.create(render())});
 expect(switches().map(n=>n.props.value)).toEqual([true,false,true,true]);
 await act(async()=>tree.unmount());
});

test('语言切换立即更新外观页且在系统语言变化后保留',async()=>{
 let tree;const render=()=> <AppearanceSettingsScreen focused systemLanguage="zh_CN" onBack={()=>{}} onDetail={()=>{}}/>;
 await act(async()=>{tree=TestRenderer.create(render())});
 const press=label=>act(async()=>tree.root.findAllByType('Pressable').find(n=>n.props.accessibilityLabel===label).props.onPress());
 await press('语言');await press('English (en_US)');
 expect(tree.root.findAllByType('Switch').some(n=>n.props.accessibilityLabel==='Show plugin home')).toBe(true);
 await act(async()=>tree.unmount());await act(async()=>{tree=TestRenderer.create(render())});
 await press('Language');await press('Follow system');
 expect(tree.root.findAllByType('Switch').some(n=>n.props.accessibilityLabel==='显示插件首页')).toBe(true);
 await act(async()=>tree.unmount());
});
test('墨水屏开关同步阅读优化，刷新模式可禁用',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(<EinkSettingsScreen focused dark locale="zh_CN" detected={false} onBack={()=>{}}/>)});
 const toggle=(label,value)=>act(async()=>tree.root.findAllByType('Switch').find(n=>n.props.accessibilityLabel===label).props.onValueChange(value));
 await toggle('启用墨水屏模式',true);await toggle('去除页面切换动画',false);
 expect(JSON.parse(mockValues.get('reader:einkSettings:v1')).noRouteTransition).toBe(false);
 await act(async()=>tree.root.findAllByType('Pressable').find(n=>n.props.accessibilityLabel==='整屏刷新方式').props.onPress());
 await act(async()=>tree.root.findAllByType('Pressable').find(n=>n.props.accessibilityRole==='radio').props.onPress());
 expect(JSON.parse(mockValues.get('reader:einkSettings:v1')).refreshMode).toBe('none');
 expect(tree.root.findAllByType('Pressable').some(n=>n.props.accessibilityLabel==='立即整屏刷新')).toBe(false);
 await act(async()=>tree.unmount());
});

import {ThemeColorScreen} from '../src/settings/ThemeColorScreen';
import {refreshTheme} from '../src/ui/useCalm';
import {breezeStorage} from '../src/storage/storage';
import {seedKey,blackKey,seeds,tokens,argb,hsv} from '../src/ui/themeColor';
test('颜色预设、纯黑和自定义颜色使用原版规则',()=>{
 for(const row of seeds){
 const seed=Number('0xff'+row[2]);
 expect(tokens(seed,false,true)).toMatchObject({accent:'#'+row[2],bg:'#'+row[3],surface2:'#'+row[4]});
 expect(tokens(seed,true,false)).toMatchObject({accent:'#'+row[5],bg:'#'+row[6],surface2:'#'+row[7],accentFg:'#'+row[8]});
 expect(tokens(seed,true,true)).toMatchObject({bg:'#000000',surface:'#10131A',surface2:'#191E2A'});
 }
 for(const seed of [0xff000000,0xffffffff,0xff6742ed,0xffababab,0xffaabb09]){
 const {h,s,v}=hsv(seed);expect(argb(h,s,v)).toBe(seed);
 }
 expect(tokens(0xff000000,false,false).accent).toBe('#6B6B6B');
 expect(tokens(0xffffff00,false,false).accentFg).toBe('#0B1929');
});
test('主题颜色即时联动，选择预设、色环和全部色卡，恢复持久化选择',async()=>{
 let tree;const onColor=jest.fn();
 const view=<><AppearanceSettingsScreen focused systemScheme="dark" onColor={onColor} onBack={()=>{}}/><ThemeColorScreen focused dark english={false} onBack={()=>{}}/></>;
 await act(async()=>{refreshTheme(breezeStorage);tree=TestRenderer.create(view)});
 const button=label=>tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel===label);
 const black=()=>tree.root.findAllByType('Switch').find(x=>x.props.accessibilityLabel==='纯黑模式');
 const bg=()=>tree.root.findAllByType('SafeAreaView').map(x=>x.props.style.backgroundColor);
 expect(bg()).toEqual(['#000000','#000000']);
 await act(async()=>button('主题颜色').props.onPress());
 expect(onColor).toHaveBeenCalledTimes(1);
 expect(tree.root.findAllByType('Pressable').filter(x=>x.props.accessibilityRole==='radio')).toHaveLength(25);
 await act(async()=>{black().props.onValueChange(false);button('薄荷').props.onPress()});
 expect(mockValues.get(blackKey)).toBe('false');
 expect(mockValues.get(seedKey)).toBe(String(0xff18a883));
 expect(bg()).toEqual(['#121B1A','#121B1A']);
 const picker=()=>tree.root.findAllByType('View').find(x=>x.props.accessibilityLabel==='色环');
 const point=(locationX,locationY)=>({nativeEvent:{locationX,locationY}});
 await act(async()=>picker().props.onResponderGrant(point(120,120)));
 expect(mockValues.get(seedKey)).toBe(String(argb(hsv(0xff18a883).h,.5,.5)));
 await act(async()=>picker().props.onResponderGrant(point(230,120)));
 expect(mockValues.get(seedKey)).toBe(String(0xff804040));
 await act(async()=>picker().props.onResponderMove(point(120,230)));
 expect(mockValues.get(seedKey)).toBe(String(argb(90,.5,.5)));
 await act(async()=>button('水鸭色').props.onPress());
 expect(mockValues.get(seedKey)).toBe(String(0xff009688));
 await act(async()=>tree.unmount());
 const saved=new Map(mockValues);mockValues.clear();refreshTheme(breezeStorage);
 saved.forEach((v,k)=>mockValues.set(k,v));refreshTheme(breezeStorage);
 await act(async()=>{tree=TestRenderer.create(view)});
 expect(button('水鸭色').props.accessibilityState.checked).toBe(true);
 expect(black().props.value).toBe(false);
 await act(async()=>tree.unmount());
 mockValues.clear();refreshTheme(breezeStorage);
});