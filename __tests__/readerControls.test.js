import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {ReaderControlBar,ReaderSettingsSheet,ReaderSettingButton,ReaderSettingChoices,ReaderSettingSwitch} from '../src/reader/ReaderControls';
let mockWindow={width:390,height:844};
jest.mock('@gorhom/bottom-sheet',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('BottomSheet'),BottomSheetView:c('BottomSheetView'),BottomSheetScrollView:c('BottomSheetScrollView')};});
jest.mock('../src/ui/InTreeOverlay',()=>({InTreeOverlay:({children,...props})=>require('react').createElement('Overlay',props,children)}));
jest.mock('react-native',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {Pressable:c('Pressable'),Text:c('Text'),View:c('View'),ScrollView:c('ScrollView'),Switch:c('Switch'),useWindowDimensions:()=>mockWindow};});
jest.mock('react-native-svg',()=>{const React=require('react');const c=name=>({children,...props})=>React.createElement(name,props,children);return {__esModule:true,default:c('Svg'),Path:c('Path')};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('阅读器底部控件映射章节、首页、目录和设置，边界不可点击',async()=>{
 const callbacks={onPrevious:jest.fn(),onHome:jest.fn(),onChapters:jest.fn(),onSettings:jest.fn(),onNext:jest.fn()};let tree;
 await act(async()=>{tree=TestRenderer.create(<ReaderControlBar busy={false} hasPrevious={false} hasNext {...callbacks}><TextMarker/></ReaderControlBar>);});
 const controls=tree.root.findAllByType('Pressable');expect(controls.map(item=>item.props.accessibilityLabel)).toEqual(['上一章','返回首页','选择章节','阅读','下一章']);expect(controls[0].props.disabled).toBe(true);expect(controls[4].props.disabled).toBe(false);
 await act(async()=>controls[3].props.onPress());expect(callbacks.onSettings).toHaveBeenCalledTimes(1);expect(tree.root.findAllByType('TextMarker')).toHaveLength(1);await act(async()=>tree.unmount());
});
function TextMarker(){return React.createElement('TextMarker');}
test('阅读设置挂载在树内浮层，关闭按钮和遮罩使用相同回调',async()=>{
 const close=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<ReaderSettingsSheet visible onClose={close} tab="read" onTabChange={()=>{}}><TextMarker/></ReaderSettingsSheet>);});
 expect(tree.root.findByType('Overlay').props.visible).toBe(true);expect(tree.root.findByType('Overlay').props.fullScreen).toBe(true);expect(tree.root.findByType('BottomSheet').props.backdropComponent).toBeDefined();await act(async()=>{tree.root.findByType('Overlay').props.onRequestClose();tree.root.findByType('BottomSheet').props.onClose();});expect(close).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());
});

test('设置选项保持可访问且触发原有行为',async()=>{const press=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<ReaderSettingButton label="关闭异形屏适配" onPress={press}/>);});const button=tree.root.findByType('Pressable');expect(button.props.accessibilityLabel).toBe('关闭异形屏适配');await act(async()=>button.props.onPress());expect(press).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());});

test('阅读设置四个标签标记选中项并切换编辑范围',async()=>{const onTabChange=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<ReaderSettingsSheet visible onClose={()=>{}} tab="read" onTabChange={onTabChange}><TextMarker/></ReaderSettingsSheet>);});const tabs=tree.root.findAllByType('Pressable').filter(x=>x.props.accessibilityRole==='tab');expect(tabs.map(x=>x.props.accessibilityLabel)).toEqual(['阅读','手势','信息条','本漫']);expect(tabs[0].props.accessibilityState.selected).toBe(true);await act(async()=>tabs[3].props.onPress());expect(onTabChange).toHaveBeenCalledWith('comic');await act(async()=>tree.update(<ReaderSettingsSheet visible onClose={()=>{}} tab="comic" onTabChange={onTabChange}><TextMarker/></ReaderSettingsSheet>));expect(tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel==='本漫').props.accessibilityState.selected).toBe(true);await act(async()=>tree.unmount());});

test('全局阅读设置不显示本漫标签',async()=>{let tree;await act(async()=>{tree=TestRenderer.create(<ReaderSettingsSheet visible allowComic={false} onClose={()=>{}} tab="read" onTabChange={()=>{}}><TextMarker/></ReaderSettingsSheet>);});expect(tree.root.findAllByType('Pressable').filter(x=>x.props.accessibilityRole==='tab').map(x=>x.props.accessibilityLabel)).toEqual(['阅读','手势','信息条']);await act(async()=>tree.unmount());});

test('阅读模式直接选择并准确标记当前值',async()=>{const onChange=jest.fn();let tree;const options=[{value:'column',label:'条漫'},{value:'ltr',label:'从左到右'},{value:'rtl',label:'从右到左'}];await act(async()=>{tree=TestRenderer.create(<ReaderSettingChoices title="阅读模式" value="column" options={options} onChange={onChange}/>);});const radios=tree.root.findAllByType('Pressable');expect(radios.map(x=>x.props.accessibilityState.checked)).toEqual([true,false,false]);await act(async()=>{radios[0].props.onPress();radios[2].props.onPress();});expect(onChange).toHaveBeenCalledTimes(1);expect(onChange).toHaveBeenCalledWith('rtl');await act(async()=>tree.unmount());});

test('横屏紧凑布局把按钮和滑杆并排显示',async()=>{mockWindow={width:812,height:375};let tree;await act(async()=>{tree=TestRenderer.create(<ReaderControlBar busy={false} hasPrevious hasNext onPrevious={()=>{}} onHome={()=>{}} onChapters={()=>{}} onSettings={()=>{}} onNext={()=>{}}><TextMarker/></ReaderControlBar>);});const views=tree.root.findAllByType('View');expect(views.some(view=>view.props.style?.flex===1&&view.props.style?.marginLeft===12)).toBe(true);expect(views.some(view=>view.props.style?.flexDirection==='row'&&view.props.style?.width==='100%')).toBe(true);await act(async()=>tree.unmount());mockWindow={width:390,height:844};});

test('手势开关显示当前值并返回明确的新状态',async()=>{const onChange=jest.fn();let tree;await act(async()=>{tree=TestRenderer.create(<ReaderSettingSwitch title="双击缩放" subtitle="双击图片缩放" value={false} onChange={onChange}/>);});const control=tree.root.findByType('Switch');expect(control.props.accessibilityLabel).toBe('双击缩放');expect(control.props.value).toBe(false);await act(async()=>control.props.onValueChange(true));expect(onChange).toHaveBeenCalledWith(true);await act(async()=>tree.unmount());});

test('主题切换时设置面板与子控件同步切换配色',async()=>{
 let tree;const render=dark=><ReaderSettingsSheet visible dark={dark} onClose={()=>{}} tab="read" onTabChange={()=>{}}><ReaderSettingSwitch title="状态栏" subtitle="说明" value={false} onChange={()=>{}}/><ReaderSettingChoices title="模式" value="light" options={[{value:'light',label:'浅色'},{value:'dark',label:'深色'}]} onChange={()=>{}}/></ReaderSettingsSheet>;
 await act(async()=>{tree=TestRenderer.create(render(false));});
 expect(tree.root.findByType('BottomSheet').props.backgroundStyle.backgroundColor).toBe('#faf8fc');
 expect(tree.root.findAllByType('Text').find(x=>x.props.children==='状态栏').props.style.color).toBe('#25212a');
 await act(async()=>tree.update(render(true)));
 expect(tree.root.findByType('BottomSheet').props.backgroundStyle.backgroundColor).toBe('#141218');
 expect(tree.root.findAllByType('Text').find(x=>x.props.children==='状态栏').props.style.color).toBe('#e6e0e9');
 expect(tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityLabel==='深色').props.style.backgroundColor).toBe('#2b2930');
 await act(async()=>tree.unmount());
});

test('阅读工具栏随主题切换按钮和滑杆容器配色',async()=>{
 let tree;const render=dark=><ReaderControlBar dark={dark} busy={false} hasPrevious hasNext onPrevious={()=>{}} onHome={()=>{}} onChapters={()=>{}} onSettings={()=>{}} onNext={()=>{}}><TextMarker/></ReaderControlBar>;
 await act(async()=>{tree=TestRenderer.create(render(false));});
 const button=()=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='阅读');
 expect(button().props.style({pressed:false}).backgroundColor).toBe('transparent');
 await act(async()=>tree.update(render(true)));
 expect(button().props.style({pressed:true}).backgroundColor).toBe('#68B5FF1f');
 expect(tree.root.findAllByType('Path').find(item=>item.props.fill==='#A5B4CB')).toBeTruthy();
 await act(async()=>tree.unmount());
});

test('全屏阅读设置内容避开左右及底部安全区',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(<ReaderSettingsSheet visible leftInset={59} rightInset={21} bottomInset={34} onClose={()=>{}} tab="read" onTabChange={()=>{}}><TextMarker/></ReaderSettingsSheet>);});
 const frame=tree.root.findAllByType('View').find(item=>typeof item.props.onLayout==='function'&&item.props.style?.flex===1);await act(async()=>frame.props.onLayout({nativeEvent:{layout:{width:874,height:402}}}));
 const scroll=tree.root.findByType('BottomSheetScrollView');expect(scroll.props.contentContainerStyle).toMatchObject({paddingLeft:75,paddingRight:37,paddingBottom:46});expect(scroll.findAllByType('View').some(item=>item.props.style?.width===762)).toBe(true);
 const tabs=tree.root.findByProps({accessibilityRole:'tablist'});expect(tabs.props.style).toMatchObject({paddingLeft:75,paddingRight:37});
 await act(async()=>tree.unmount());
});

test('旋转时设置内容重新按新安全区和宽度布局',async()=>{
 let tree;const render=(left,right)=><ReaderSettingsSheet visible leftInset={left} rightInset={right} onClose={()=>{}} tab="read" onTabChange={()=>{}}><TextMarker/></ReaderSettingsSheet>;
 await act(async()=>{tree=TestRenderer.create(render(62,62));});
 const resize=async(width,height)=>{const frame=tree.root.findAllByType('View').find(item=>typeof item.props.onLayout==='function'&&item.props.style?.flex===1);await act(async()=>frame.props.onLayout({nativeEvent:{layout:{width,height}}}));};
 await resize(874,402);expect(tree.root.findByType('BottomSheetScrollView').findAllByType('View').some(item=>item.props.style?.width===718)).toBe(true);
 await act(async()=>tree.update(render(0,0)));await resize(402,874);
 expect(tree.root.findByType('BottomSheetScrollView').findAllByType('View').some(item=>item.props.style?.width===370)).toBe(true);
 await act(async()=>tree.unmount());
});

test('设置页旋转和切换标签时恢复各自的滚动位置，关闭后重置',async()=>{
 let tree;const render=(tab,visible=true,left=0)=><ReaderSettingsSheet visible={visible} leftInset={left} onClose={()=>{}} tab={tab} onTabChange={()=>{}}><TextMarker/></ReaderSettingsSheet>;
 await act(async()=>{tree=TestRenderer.create(render('read'));});
 const scroll=()=>tree.root.findByType('BottomSheetScrollView');
 await act(async()=>scroll().props.onScroll({nativeEvent:{contentOffset:{y:320}}}));
 await act(async()=>tree.update(render('gesture')));expect(scroll().props.contentOffset.y).toBe(0);
 await act(async()=>scroll().props.onScroll({nativeEvent:{contentOffset:{y:75}}}));
 await act(async()=>tree.update(render('read')));expect(scroll().props.contentOffset.y).toBe(320);
 await act(async()=>tree.update(render('read',true,59)));expect(scroll().props.contentOffset.y).toBe(320);
 await act(async()=>tree.update(render('gesture',true,59)));expect(scroll().props.contentOffset.y).toBe(75);
 await act(async()=>tree.update(render('gesture',false,59)));
 await act(async()=>tree.update(render('read',true,59)));expect(scroll().props.contentOffset.y).toBe(0);
 await act(async()=>tree.unmount());
});
