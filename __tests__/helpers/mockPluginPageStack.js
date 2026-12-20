const React=require('react');
const {View}=require('react-native');

// 测试夹具仅模拟页面容器；真实导航状态由 PluginPageStack 独立验证。
exports.PluginPageStack=React.forwardRef(function MockPluginPageStack({root,renderPage,onChange},ref){
 const [routes,setRoutes]=React.useState([]),current=React.useRef([]),sequence=React.useRef(0);
 const apply=next=>{current.current=next;setRoutes(next);};
 React.useImperativeHandle(ref,()=>({push:tab=>apply([...current.current,{key:`page-${++sequence.current}`,tab}]),back:()=>{if(!current.current.length)return false;apply(current.current.slice(0,-1));return true;},reset:()=>apply([])}));
 React.useLayoutEffect(()=>onChange(routes),[routes,onChange]);
 return <><View style={{flex:1,display:routes.length?'none':'flex'}}>{root}</View>{routes.map((route,index)=><View key={route.key} style={{flex:1,display:index===routes.length-1?'flex':'none'}}>{renderPage(route)}</View>)}</>;
});
