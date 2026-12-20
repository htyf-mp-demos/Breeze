import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {SearchInputBar} from '../src/plugin/SearchInputBar';
import jssdk from '@htyf-mp/js-sdk';
import {notifyLayoutTransition} from '../src/navigation/layoutTransition';
jest.mock('react-native',()=>{const React=require('react');const c=name=>React.forwardRef(({children,...props},ref)=>React.createElement(name,{...props,ref},children));return {Pressable:c('Pressable'),Text:c('Text'),TextInput:c('TextInput'),View:c('View')};});
jest.mock('@htyf-mp/js-sdk',()=>({__esModule:true,default:{getMenuButtonBoundingClientRect:jest.fn(()=>null)}}));
jest.mock('react-native-svg',()=>{const React=require('react');return {__esModule:true,default:({children,...props})=>React.createElement('Svg',props,children),Path:props=>React.createElement('Path',props)};});
global.IS_REACT_ACT_ENVIRONMENT=true;
afterEach(()=>{jssdk.getMenuButtonBoundingClientRect.mockReset();jssdk.getMenuButtonBoundingClientRect.mockReturnValue(null);jest.useRealTimers();});
test('导航动画结束后重新测量胶囊，避免搜索按钮被覆盖',async()=>{
 jest.useFakeTimers();let x=-120,tree;
 jssdk.getMenuButtonBoundingClientRect.mockReturnValue({left:306,right:390,top:72,bottom:102});
 await act(async()=>{tree=TestRenderer.create(<SearchInputBar keyword="cat" disabled={false} onChange={()=>{}} onSubmit={()=>{}} onBack={()=>{}} onFilter={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(x,64,402,64)})});});
 await act(async()=>{jest.advanceTimersByTime(100);});
 expect(tree.root.findAllByType('View')[0].props.style.paddingRight).toBe(0);
 x=0;await act(async()=>{notifyLayoutTransition();jest.runOnlyPendingTimers();});
 expect(tree.root.findAllByType('View')[0].props.style.paddingRight).toBe(104);
 await act(async()=>tree.unmount());
});
test('搜索输入栏提交、选择图源和返回分别调用对应动作',async()=>{
 const onSubmit=jest.fn(),onBack=jest.fn(),onFilter=jest.fn(),onChange=jest.fn();let tree;
 await act(async()=>{tree=TestRenderer.create(<SearchInputBar keyword="漫画" disabled={false} onChange={onChange} onSubmit={onSubmit} onBack={onBack} onFilter={onFilter}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,64)})});});
 for(const label of ['返回','选择搜索图源','提交搜索'])await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel===label).props.onPress());
 await act(async()=>tree.root.findByType('TextInput').props.onChangeText('新词'));
 expect(onBack).toHaveBeenCalledTimes(1);expect(onFilter).toHaveBeenCalledTimes(1);expect(onSubmit).toHaveBeenCalledTimes(1);expect(onChange).toHaveBeenCalledWith('新词');await act(async()=>tree.unmount());
});
test('仅初次进入时自动聚焦，返回搜索页时不抢占焦点',async()=>{
 let tree;const props={keyword:'',disabled:false,onChange:()=>{},onSubmit:()=>{},onBack:()=>{},onFilter:()=>{}};
 await act(async()=>{tree=TestRenderer.create(<SearchInputBar {...props} autoFocus={true}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,64)})});});
 expect(tree.root.findByType('TextInput').props.autoFocus).toBe(true);
 await act(async()=>tree.update(<SearchInputBar {...props} autoFocus={false}/>));
 expect(tree.root.findByType('TextInput').props.autoFocus).toBe(false);
 await act(async()=>tree.unmount());
});
test('单图源输入页使用高级筛选入口',async()=>{
 let tree;const onFilter=jest.fn();
 await act(async()=>{tree=TestRenderer.create(<SearchInputBar keyword="x" disabled={false} filterLabel="高级筛选" onChange={()=>{}} onSubmit={()=>{}} onBack={()=>{}} onFilter={onFilter}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,64)})});});
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='高级筛选').props.onPress());
 expect(onFilter).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());
});
test('有关键词时清空输入，空关键词时关闭输入焦点',async()=>{
 let tree;const onChange=jest.fn(),blur=jest.fn();
 const props={keyword:'漫画',disabled:false,autoFocus:true,onChange,onSubmit:()=>{},onBack:()=>{},onFilter:()=>{}};
 await act(async()=>{tree=TestRenderer.create(<SearchInputBar {...props}/>,{createNodeMock:element=>element.type==='TextInput'?{blur}:{measureInWindow:callback=>callback(0,0,390,64)}});});
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='清空搜索关键词').props.onPress());
 expect(onChange).toHaveBeenCalledWith('');
 await act(async()=>tree.update(<SearchInputBar {...props} keyword=""/>));
 await act(async()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='关闭搜索输入').props.onPress());
 expect(blur).toHaveBeenCalledTimes(1);await act(async()=>tree.unmount());
});
test('长关键词在聚焦时扩展高度并限制六行，粘贴换行不会改变搜索语义',async()=>{
 let tree;const onChange=jest.fn();
 await act(async()=>{tree=TestRenderer.create(<SearchInputBar keyword="long" disabled={false} autoFocus onChange={onChange} onSubmit={()=>{}} onBack={()=>{}} onFilter={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,64)})});});
 const field=tree.root.findByType('TextInput');expect(field.props.multiline).toBe(true);expect(field.props.submitBehavior).toBe('blurAndSubmit');
 await act(async()=>field.props.onChangeText('第一行\n第二行'));expect(onChange).toHaveBeenCalledWith('第一行第二行');
 await act(async()=>field.props.onLayout({nativeEvent:{layout:{width:100}}}));
 const measure=tree.root.findAllByType('Text').find(node=>node.props.onTextLayout);
 await act(async()=>measure.props.onTextLayout({nativeEvent:{lines:Array(20).fill({})}}));
 expect(tree.root.findByType('TextInput').props.style.height).toBeLessThanOrEqual(160);
 await act(async()=>tree.unmount());
});
test('图源不可用时键盘搜索不会提交，恢复后可以提交',async()=>{
 let tree;const onSubmit=jest.fn();const props={keyword:'test',disabled:true,onChange:()=>{},onSubmit,onBack:()=>{},onFilter:()=>{}};
 await act(async()=>{tree=TestRenderer.create(<SearchInputBar {...props}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,64)})});});
 await act(async()=>tree.root.findByType('TextInput').props.onSubmitEditing());expect(onSubmit).not.toHaveBeenCalled();
 await act(async()=>tree.update(<SearchInputBar {...props} disabled={false}/>));
 await act(async()=>tree.root.findByType('TextInput').props.onSubmitEditing());expect(onSubmit).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});
test('搜索输入栏在明暗主题切换时保持文字和图标可读',async()=>{
 let tree;const props={keyword:'漫画',disabled:false,onChange:()=>{},onSubmit:()=>{},onBack:()=>{},onFilter:()=>{}};
 await act(async()=>{tree=TestRenderer.create(<SearchInputBar {...props} dark/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,64)})});});
 expect(tree.root.findByType('TextInput').props.style.color).toBe('#e6e0e9');expect(tree.root.findByType('TextInput').props.placeholderTextColor).toBe('#cac4d0');
 await act(async()=>tree.update(<SearchInputBar {...props}/>));expect(tree.root.findByType('TextInput').props.style.color).toBe('#222');await act(async()=>tree.unmount());
});
