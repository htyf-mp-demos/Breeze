import {columnViewabilityConfig} from '../src/reader/columnViewability';

test('条漫统计包括只露出少于视口百分之一的图片，完全不可见的图片不计入',()=>{
 // 使用实际 RN 列表计算器，验证配置与其几何边界处理，而不是复制算法。
 const babel=require('@babel/core');
 const file=require.resolve('@react-native/virtualized-lists/Lists/ViewabilityHelper');
 const code=babel.transformFileSync(file,{presets:['module:@react-native/babel-preset'],configFile:false,babelrc:false}).code;
 const mod={exports:{}};
 const resolve=name=>name==='./ListMetricsAggregator'?{}:require(name);
 new Function('require','module','exports',code)(resolve,mod,mod.exports);
 const Helper=mod.exports.default,helper=new Helper(columnViewabilityConfig);
 const props={data:[0,1,2],getItemCount:data=>data.length};
 const metrics={getCellMetrics:index=>[{offset:0,length:798},{offset:798,length:400},{offset:1198,length:100}][index]};
 expect(helper.computeViewableItems(props,0,800,metrics)).toEqual([0,1]);
 expect(helper.computeViewableItems(props,0,798,metrics)).toEqual([0]);
 helper.dispose();
});
