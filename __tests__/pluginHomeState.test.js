jest.mock('../src/navigation/PluginPageStack',()=>require('./helpers/mockPluginPageStack'));
import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {PluginHomeView} from '../src/plugin/PluginHomeView';
import {notifyLayoutTransition} from '../src/navigation/layoutTransition';
import {PluginUnauthorizedError} from '../src/plugin/unifiedComicPlugin';
let mockDimensions={width:390,height:844},mockScreen={width:390,height:844},mockCapsule=null;

jest.mock('react-native',()=>{
 const React=require('react');
 const component=name=>React.forwardRef(({children,...props},ref)=>React.createElement(name,{...props,ref},children));
 return {Dimensions:{get:()=>mockScreen},ActivityIndicator:component('ActivityIndicator'),Modal:({visible,children,...props})=>visible?React.createElement('Modal',props,children):null,Pressable:component('Pressable'),ScrollView:component('ScrollView'),Text:component('Text'),View:component('View'),FlatList:({data,renderItem})=>React.createElement('FlatList',null,data.map((item,index)=>React.createElement(React.Fragment,{key:index},renderItem({item,index})))),useWindowDimensions:()=>mockDimensions};
});
jest.mock('@htyf-mp/js-sdk',()=>({__esModule:true,default:{getMenuButtonBoundingClientRect:()=>mockCapsule}}));
jest.mock('@react-native-clipboard/clipboard',()=>({__esModule:true,default:{setString:jest.fn()}}));
jest.mock('react-native-svg',()=>{const React=require('react');return {__esModule:true,default:({children,...props})=>React.createElement('Svg',props,children),Path:props=>React.createElement('Path',props)};});
global.IS_REACT_ACT_ENVIRONMENT=true;

test('返回动画期间保留已确认避让，动画结束后按实际坐标更新',async()=>{
 jest.useFakeTimers();mockCapsule={left:305,right:392,top:71,bottom:103};let x=0,tree;
 const plugin={call:async()=>({data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[]}}}]}})};
 const render=active=><PluginHomeView active={active} plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>;
 try{
  await act(async()=>{tree=TestRenderer.create(render(true),{createNodeMock:()=>({measureInWindow:callback=>callback(x,62,402,52)})});});
  const bar=()=>tree.root.findAllByType('View').find(node=>node.props.style?.minHeight===52);
  expect(tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='搜索').props.style.minHeight).toBeGreaterThanOrEqual(44);
  await act(async()=>jest.advanceTimersByTime(100));expect(bar().props.style.paddingRight).toBe(105);
  await act(async()=>tree.update(render(false)));x=-116;
  await act(async()=>bar().props.onLayout());expect(bar().props.style.paddingRight).toBe(105);
  await act(async()=>tree.update(render(true)));
  await act(async()=>jest.advanceTimersByTime(500));expect(bar().props.style.paddingRight).toBe(105);
  x=0;await act(async()=>{notifyLayoutTransition();jest.advanceTimersByTime(20);});expect(bar().props.style.paddingRight).toBe(105);
  mockCapsule=null;await act(async()=>bar().props.onLayout());expect(bar().props.style.paddingRight).toBe(0);
  await act(async()=>tree.unmount());
 }finally{mockCapsule=null;jest.useRealTimers();}
});

test('切换已访问首页标签时保留筛选和列表，未访问标签不会预加载',async()=>{
 const calls=[];const plugin={call:async(path,args)=>{calls.push([path,args]);if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'hot',title:'热门',scene:{filter:{fnPath:'filter'},body:{request:{fnPath:'list',core:{kind:'hot'}}}}},{id:'new',title:'最新',scene:{body:{request:{fnPath:'list',core:{kind:'new'}}}}}]}};if(path==='filter')return {scheme:{fields:[{kind:'choice',key:'sort',label:'排序',options:[{label:'默认',value:'default',result:{core:{sort:'default'}}},{label:'最新优先',value:'new',result:{core:{sort:'new'}}}]}]},data:{values:{sort:'default'}}};if(path==='list')return {data:{items:[{id:'1',title:args[0].kind==='new'?'最新漫画':args[0].sort==='new'?'筛选漫画':'默认漫画'}],hasReachedMax:true}};}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={item=><TextItem title={item.title}/>} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const listCalls=()=>calls.filter(([path])=>path==='list');expect(listCalls()).toHaveLength(1);
 const click=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>(Array.isArray(text.props.children)?text.props.children.join(''):text.props.children)===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 await click('筛选');await click('最新优先');await click('确定');expect(listCalls()).toHaveLength(2);
 await click('最新');expect(listCalls()).toHaveLength(3);
 await click('热门');expect(listCalls()).toHaveLength(3);
 const selected=tree.root.findAllByType('TextItem').find(item=>item.props.title==='筛选漫画');expect(selected).toBeTruthy();
 await click('筛选');expect(tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(text=>text.props.children==='最新优先')).props.accessibilityState.selected).toBe(true);
 await act(async()=>tree.unmount());
});
function TextItem({title}){return React.createElement('TextItem',{title});}

test('首页标题动作打开嵌套页面时保留已挂载的首页内容',async()=>{
 let resolvePage;let mounts=0,unmounts=0;
 const child={scheme:{body:{type:'chip-list',key:'chips'}},data:{chips:[{label:'打开列表',action:{type:'openComicList',payload:{scene:{title:'分类',body:{request:{fnPath:'list'}}}}}}]}};
 const plugin={call:(path)=>{if(path==='getPluginHomePagesBundle')return Promise.resolve({data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开功能',icon:'settings',action:{type:'openPluginFunction',payload:{id:'child'}}}]},page:{scheme:{body:{type:'action-grid',key:'tiles'}},data:{tiles:[{title:'首页卡片',action:{type:'none'}}]}}}]}});if(path==='getFunctionPage')return new Promise(resolve=>{resolvePage=resolve;});if(path==='list')return Promise.resolve({data:{items:[],hasReachedMax:true}});}};
 function Probe(){React.useEffect(()=>{mounts++;return()=>{unmounts++;};},[]);return <TextItem title="首页卡片"/>;}
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=> <Probe/>} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const click=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 await click('打开功能');expect(mounts).toBe(1);expect(unmounts).toBe(0);
 await act(async()=>resolvePage(child));await click('打开列表');expect(mounts).toBe(1);expect(unmounts).toBe(0);
 await click('返回');expect(tree.root.findAllByType('Text').some(item=>item.props.children==='打开列表')).toBe(true);
 await click('返回');expect(mounts).toBe(1);expect(unmounts).toBe(0);
 await act(async()=>tree.unmount());expect(unmounts).toBe(1);
});

test('弹窗形式的插件功能支持失败重试并保留首页',async()=>{
 let attempts=0;
 const plugin={call:async(path)=>{if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'弹窗功能',action:{type:'openPluginFunction',payload:{id:'dialog',title:'功能弹窗',presentation:'dialog'}}}]},page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'首页内容'}]}}}]}};if(path==='getFunctionPage'){attempts++;if(attempts===1)throw Error('加载失败');return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'弹窗内容'}]}};}}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 await press('弹窗功能');expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(1);expect(tree.root.findAllByType('Text').some(x=>x.props.children==='加载失败')).toBe(true);
 await press('重试');expect(attempts).toBe(2);expect(tree.root.findAllByType('Text').some(x=>x.props.children==='弹窗内容')).toBe(true);
 await press('关闭');expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(0);expect(tree.root.findAllByType('Text').some(x=>x.props.children==='首页内容')).toBe(true);
 await act(async()=>tree.unmount());
});

test('功能弹窗打开列表后返回，恢复原弹窗而不重新请求',async()=>{
 let calls=0;
 const plugin={call:async(path)=>{if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'弹窗功能',action:{type:'openPluginFunction',payload:{id:'dialog',presentation:'dialog'}}}]},page:{scheme:{body:{type:'list',children:[]}},data:{}}}]}};if(path==='getFunctionPage'){calls++;return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开列表',action:{type:'openComicList',payload:{scene:{title:'分类',body:{request:{fnPath:'list'}}}}}}]}};}if(path==='list')return {data:{items:[],hasReachedMax:true}};}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 await press('弹窗功能');await press('打开列表');expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(0);
 await press('返回');expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(1);expect(calls).toBe(1);
 await act(async()=>tree.unmount());
});

test('功能弹窗可打开另一个弹窗，关闭子弹窗恢复父内容',async()=>{
 const calls=[];const plugin={call:async(path,args)=>{if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开父弹窗',action:{type:'openPluginFunction',payload:{id:'parent',title:'父弹窗',presentation:'dialog'}}}]},page:{scheme:{body:{type:'list',children:[]}},data:{}}}]}};if(path==='getFunctionPage'){const id=args[0].id;calls.push(id);return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:id==='parent'?[{label:'打开子弹窗',action:{type:'openPluginFunction',payload:{id:'child',title:'子弹窗',presentation:'dialog'}}}]:[{label:'子内容'}]}};}}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 await press('打开父弹窗');await press('打开子弹窗');expect(tree.root.findAllByType('Text').some(item=>item.props.children==='子弹窗')).toBe(true);
 await press('关闭');expect(tree.root.findAllByType('Text').some(item=>item.props.children==='父弹窗')).toBe(true);expect(calls).toEqual(['parent','child']);
 await press('关闭');expect(tree.root.findAllByType('View').filter(item=>item.props.testID==='in-tree-overlay')).toHaveLength(0);await act(async()=>tree.unmount());
});

test('功能弹窗中的嵌套网格按弹窗内容宽度计算卡片',async()=>{
 const widths=[];const plugin={call:async(path)=>path==='getPluginHomePagesBundle'?{data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开功能',action:{type:'openPluginFunction',payload:{id:'dialog',presentation:'dialog'}}}]},page:{scheme:{body:{type:'list',children:[]}},data:{}}}]}}:{scheme:{body:{type:'list',children:[{type:'action-grid',key:'tiles'}]}},data:{tiles:[{title:'分类',action:{type:'none'}}]}}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={(item,onPress,width)=>{widths.push(width);return <TextItem title={item.title}/>;}} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='打开功能').props.onPress());
 const content=tree.root.findAllByType('View').find(item=>item.props.testID==='function-dialog-content');
 await act(async()=>content.props.onLayout({nativeEvent:{layout:{width:280}}}));
 expect(widths.at(-1)).toBe(122);await act(async()=>tree.unmount());
});

test('动态漫画网格使用源版边距与列宽且不受详情布局开关影响',async()=>{
 const widths=[];const plugin={call:async()=>({data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'comic-grid',key:'books'}},data:{books:[{id:'1',title:'漫画'}]}}}]}})};
 let tree;const view=detailLayout=><PluginHomeView plugin={plugin} detailLayout={detailLayout} renderItem={()=>null} renderCard={(item,onPress,width)=>{widths.push(width);return <TextItem title={item.title}/>;}} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>;
 await act(async()=>{tree=TestRenderer.create(view(false),{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 expect(widths.at(-1)).toBeCloseTo(340/3);
 await act(async()=>tree.update(view(true)));expect(widths.at(-1)).toBeCloseTo(340/3);
 await act(async()=>tree.unmount());
});

test('页面空网格与空标签不占空间，也不显示空漫画区标题',async()=>{
 const plugin={call:async()=>({data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'list',children:[{type:'chip-list',key:'empty'},{type:'action-grid',key:'empty'},{type:'comic-grid',key:'empty',title:'空漫画区'}]}},data:{empty:[]}}}]}})};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 expect(tree.root.findAllByType('Text').some(item=>item.props.children==='空漫画区')).toBe(false);
 expect(tree.root.findAllByType('View').some(item=>item.props.style?.padding===12&&item.props.style?.flexWrap==='wrap')).toBe(false);
 expect(tree.root.findAllByType('View').some(item=>item.props.style?.padding===10&&item.props.style?.flexWrap==='wrap')).toBe(false);
 await act(async()=>tree.unmount());
});

test('平板弹窗的横向漫画分区按设备尺寸而非弹窗宽度选择卡片尺寸',async()=>{
 mockDimensions={width:400,height:600};mockScreen={width:800,height:1000};const widths=[];
 const plugin={call:async(path)=>path==='getPluginHomePagesBundle'?{data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开功能',action:{type:'openPluginFunction',payload:{id:'dialog',presentation:'dialog'}}}]},page:{scheme:{body:{type:'list',children:[]}},data:{}}}]}}:{scheme:{body:{type:'comic-section-list',key:'sections'}},data:{sections:[{title:'分区',items:[{id:'a',title:'漫画'}]}]}}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={(item,onPress,width)=>{widths.push(width);return <TextItem title={item.title}/>;}} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,800,52)})});});
 await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='打开功能').props.onPress());
 await act(async()=>tree.root.findAllByType('View').find(item=>item.props.testID==='function-dialog-content').props.onLayout({nativeEvent:{layout:{width:280}}}));
 expect(widths.at(-1)).toBe(150);await act(async()=>tree.unmount());mockDimensions={width:390,height:844};mockScreen={width:390,height:844};
});

test('页面形式的插件功能进入页面后显示失败并可原地重试',async()=>{
 let attempts=0;const plugin={call:async(path)=>{if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开功能',action:{type:'openPluginFunction',payload:{id:'page',title:'功能页面'}}}]},page:{scheme:{body:{type:'list',children:[]}},data:{}}}]}};if(path==='getFunctionPage'){attempts++;if(attempts===1)throw Error('功能加载失败');return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'功能内容'}]}};}}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));if(!node)throw Error(`missing ${label}`);await act(async()=>node.props.onPress());};
 await press('打开功能');expect(tree.root.findAllByType('Text').some(item=>item.props.children==='功能页面')).toBe(true);expect(tree.root.findAllByType('Text').some(item=>item.props.children==='功能加载失败')).toBe(true);
 await press('重试');expect(attempts).toBe(2);expect(tree.root.findAllByType('Text').some(item=>item.props.children==='功能内容')).toBe(true);
 await press('返回');expect(tree.root.findAllByType('Text').some(item=>item.props.children==='功能内容')).toBe(false);await act(async()=>tree.unmount());
});

test('进入功能页时隐藏首页搜索与切换图源，返回首页恢复',async()=>{
 const plugin={call:async(path)=>path==='getPluginHomePagesBundle'?{data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'打开功能',action:{type:'openPluginFunction',payload:{id:'page',title:'功能页面'}}}]},page:{scheme:{body:{type:'list',children:[]}},data:{}}}]}}:{scheme:{body:{type:'list',children:[]}},data:{}}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const button=label=>tree.root.findAllByType('Pressable').filter(item=>item.props.accessibilityLabel===label);
 expect(button('搜索')).toHaveLength(1);expect(button('切换图源').length).toBeGreaterThan(0);
 await act(async()=>button('打开功能')[0].props.onPress());expect(button('搜索')).toHaveLength(0);expect(button('切换图源')).toHaveLength(0);
 await act(async()=>button('返回')[0].props.onPress());expect(button('搜索')).toHaveLength(1);expect(button('切换图源').length).toBeGreaterThan(0);
 await act(async()=>tree.unmount());
});

test('嵌套列表登录后重试当前失败请求，保留所在列表和首页',async()=>{
 let homeCalls=0,listCalls=0;const onLogin=jest.fn();
 const plugin={call:async(path)=>{
  if(path==='getPluginHomePagesBundle'){homeCalls++;return {data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开列表',action:{type:'openComicList',payload:{scene:{title:'分类列表',body:{request:{fnPath:'list'}}}}}}]}}}]}};}
  if(path==='list'){listCalls++;if(listCalls===1)throw new PluginUnauthorizedError('fixture','请登录');return {data:{items:[{id:'book',title:'登录后漫画'}],hasReachedMax:true}};}
 }};
 const ref=React.createRef();let tree;
 await act(async()=>{tree=TestRenderer.create(<PluginHomeView ref={ref} plugin={plugin} renderItem={item=><TextItem title={item.title}/>} renderCard={()=>null} onLogin={onLogin} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(text=>text.props.children==='打开列表')).props.onPress());
 expect(onLogin).not.toHaveBeenCalled();expect(listCalls).toBe(1);await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel==='登录图源').props.onPress());expect(onLogin).toHaveBeenCalledTimes(1);
 await act(async()=>ref.current.retryFailed());
 expect(homeCalls).toBe(1);expect(listCalls).toBe(2);
 expect(tree.root.findAllByType('Text').some(item=>item.props.children==='分类列表')).toBe(true);
 expect(tree.root.findAllByType('TextItem').some(item=>item.props.title==='登录后漫画')).toBe(true);
 await act(async()=>tree.unmount());
});

test('首页搜索动作回退外部关键词并过滤空白参数，保留已有参数优先级',async()=>{
 const onSearch=jest.fn();const plugin={call:async()=>({data:{tabs:[{id:'home',title:'首页',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'搜索动作',action:{type:'openSearch',payload:{keyword:'',source:'other',blank:'  ',zero:0,enabled:false,tag:'outer',extern:{keyword:'回退词',tag:'inner'}}}}]}}}]}})};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={onSearch} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 await act(async()=>tree.root.findAllByType('Pressable').find(item=>item.findAllByType('Text').some(text=>text.props.children==='搜索动作')).props.onPress());
 expect(onSearch).toHaveBeenCalledWith('回退词',{keyword:'回退词',tag:'inner',zero:0,enabled:false});
 await act(async()=>tree.unmount());
});
test('分页结束后同步顶部标签，已访问页面保留',async()=>{
 const calls=[];const plugin={call:async(path,args)=>{calls.push([path,args]);if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'a',title:'甲',scene:{body:{request:{fnPath:'list',core:{kind:'a'}}}}},{id:'b',title:'乙',scene:{body:{request:{fnPath:'list',core:{kind:'b'}}}}}]}};if(path==='list')return {data:{items:[{id:args[0].kind,title:args[0].kind}],hasReachedMax:true}};}};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={item=><TextItem title={item.title}/>} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52),scrollTo:()=>{}})});});
 const pager=()=>tree.root.findAllByType('ScrollView').find(x=>x.props.testID==='home-tab-pager');expect(pager().props.pagingEnabled).toBe(true);await act(async()=>pager().props.onScroll({nativeEvent:{contentOffset:{x:40}}}));expect(calls.filter(([path])=>path==='list')).toHaveLength(2);await act(async()=>pager().props.onMomentumScrollEnd({nativeEvent:{contentOffset:{x:390}}}));expect(tree.root.findAllByType('Pressable').find(x=>x.props.accessibilityRole==='tab'&&x.findAllByType('Text').some(t=>t.props.children==='乙')).props.accessibilityState.selected).toBe(true);expect(calls.filter(([path])=>path==='list')).toHaveLength(2);await act(async()=>pager().props.onMomentumScrollEnd({nativeEvent:{contentOffset:{x:0}}}));expect(calls.filter(([path])=>path==='list')).toHaveLength(2);await act(async()=>tree.unmount());
});

test('功能弹窗从子列表返回时保留用户滚动位置，忽略初始布局事件',async()=>{
 const plugin={call:async(path)=>{if(path==='getPluginHomePagesBundle')return {data:{tabs:[{id:'home',title:'首页',header:{actions:[{title:'长弹窗',action:{type:'openPluginFunction',payload:{id:'dialog',presentation:'dialog'}}}]},page:{scheme:{body:{type:'list',children:[]}},data:{}}}]}};if(path==='getFunctionPage')return {scheme:{body:{type:'chip-list',key:'items'}},data:{items:[{label:'打开子列表',action:{type:'openComicList',payload:{scene:{title:'子列表',body:{request:{fnPath:'list'}}}}}}]}};if(path==='list')return {data:{items:[],hasReachedMax:true}};}};
 const scrollTo=jest.fn(),oldRaf=global.requestAnimationFrame;global.requestAnimationFrame=callback=>{callback();return 1;};
 let tree;await act(async()=>{tree=TestRenderer.create(<PluginHomeView plugin={plugin} renderItem={()=>null} renderCard={()=>null} onLogin={()=>{}} onOpen={()=>{}} onSearch={()=>{}} onWeb={()=>{}}/>,{createNodeMock:()=>({scrollTo,measureInWindow:callback=>callback(0,0,390,52)})});});
 const press=async(label)=>{const node=tree.root.findAllByType('Pressable').find(item=>item.props.accessibilityLabel===label||item.findAllByType('Text').some(text=>text.props.children===label));await act(async()=>node.props.onPress());};
 await press('长弹窗');let scroller=tree.root.findByType('BottomSheetScrollView');
 await act(async()=>{scroller.props.onScrollBeginDrag();scroller.props.onScroll({nativeEvent:{contentOffset:{y:320}}});});
 await press('打开子列表');await press('返回');scroller=tree.root.findByType('BottomSheetScrollView');await act(async()=>{scroller.props.onLayout({nativeEvent:{layout:{height:400}}});scroller.props.onContentSizeChange(300,600);});expect(scrollTo).not.toHaveBeenCalled();await act(async()=>scroller.props.onContentSizeChange(300,900));expect(scrollTo).toHaveBeenLastCalledWith({y:320,animated:false});
 await act(async()=>scroller.props.onScroll({nativeEvent:{contentOffset:{y:0}}}));
 await press('打开子列表');await press('返回');scroller=tree.root.findByType('BottomSheetScrollView');await act(async()=>{scroller.props.onLayout({nativeEvent:{layout:{height:400}}});scroller.props.onContentSizeChange(300,900);});expect(scrollTo).toHaveBeenLastCalledWith({y:320,animated:false});
 await act(async()=>tree.unmount());global.requestAnimationFrame=oldRaf;
});

test('功能弹窗延迟测量且内容缩短时保存可达位置',async()=>{
 jest.useFakeTimers();const oldRaf=global.requestAnimationFrame;global.requestAnimationFrame=callback=>{callback();return 1;};
 const {SelectionSheet}=require('../src/ui/SelectionSheet'),position={current:320},scrollTo=jest.fn();let tree;
 const view=visible=><SelectionSheet visible={visible} onClose={()=>{}} scrollPosition={position} closeLabel="关闭" header={null} footer={null}><TextItem title="内容"/></SelectionSheet>;
 await act(async()=>{tree=TestRenderer.create(view(true),{createNodeMock:()=>({scrollTo})});});
 await act(async()=>jest.advanceTimersByTime(1500));let scroller=tree.root.findByType('BottomSheetScrollView');
 await act(async()=>{scroller.props.onLayout({nativeEvent:{layout:{height:400}}});scroller.props.onContentSizeChange(300,600);});
 expect(scrollTo).toHaveBeenLastCalledWith({y:200,animated:false});expect(position.current).toBe(200);
 await act(async()=>tree.update(view(false)));await act(async()=>tree.update(view(true)));scroller=tree.root.findByType('BottomSheetScrollView');
 await act(async()=>{scroller.props.onLayout({nativeEvent:{layout:{height:400}}});scroller.props.onContentSizeChange(300,900);});
 expect(scrollTo).toHaveBeenLastCalledWith({y:200,animated:false});
 await act(async()=>tree.unmount());global.requestAnimationFrame=oldRaf;jest.useRealTimers();
});

test('首页主题切换时标题和搜索图标使用对应配色',async()=>{
 const plugin={call:async()=>({data:{tabs:[{id:'one',title:'更新',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[]}}},{id:'two',title:'排行',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[]}}}]}})};
 const props={plugin,renderItem:()=>null,renderCard:()=>null,onLogin:()=>{},onOpen:()=>{},onSearch:()=>{},onWeb:()=>{}};let tree;
 await act(async()=>{tree=TestRenderer.create(<PluginHomeView {...props} dark/>,{createNodeMock:()=>({measureInWindow:callback=>callback(0,0,390,52)})});});
 const text=label=>tree.root.findAllByType('Text').find(node=>node.props.children===label);
 const search=()=>tree.root.findAllByType('Pressable').find(node=>node.props.accessibilityLabel==='搜索').findByType('Path');
 expect(text('更新').props.style.color).toBe('#d0bcff');expect(text('排行').props.style.color).toBe('#cac4d0');expect(search().props.fill).toBe('#e6e0e9');
 await act(async()=>tree.update(<PluginHomeView {...props} dark={false}/>));expect(text('更新').props.style.color).toBe('#6750a4');expect(search().props.fill).toBe('#333');await act(async()=>tree.unmount());
});
test('云收藏标签跟随深色主题并保持切换操作',async()=>{
 const calls=[],plugin={call:async(path)=>{calls.push(path);return {data:{tabs:[{id:'a',title:'收藏一',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[]}}},{id:'b',title:'收藏二',page:{scheme:{body:{type:'chip-list',key:'items'}},data:{items:[]}}}]}};}};let tree;
 const props={plugin,kind:'cloud',dark:true,renderItem:()=>null,renderCard:()=>null,onLogin:()=>{},onOpen:()=>{},onSearch:()=>{},onWeb:()=>{}};
 await act(async()=>{tree=TestRenderer.create(<PluginHomeView {...props}/>);});expect(calls).toContain('getPluginCloudFavoritePagesBundle');
 const tab=label=>tree.root.findAllByType('Pressable').find(node=>node.findAllByType('Text').some(text=>text.props.children===label));
 expect(tab('收藏一').findByType('Text').props.style.color).toBe('#d0bcff');await act(async()=>tab('收藏二').props.onPress());expect(tab('收藏二').props.accessibilityState.selected).toBe(true);expect(tab('收藏二').findByType('Text').props.style.color).toBe('#d0bcff');await act(async()=>tree.unmount());
});
