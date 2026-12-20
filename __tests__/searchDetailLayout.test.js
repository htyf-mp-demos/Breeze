import {searchDetailColumns,searchDetailText} from '../src/plugin/searchDetailLayout';

test('详情布局按源版内容宽度选择列数',()=>{
 expect([300,690,1040,2000].map(searchDetailColumns)).toEqual([1,2,3,4]);
});
test('优先副标题作为作者，分类最多显示两组',()=>{
 const metadata=[{type:'author',value:['甲','乙']},{type:'genre',name:'分类',value:['冒险',{name:'奇幻'}]},{type:'status',value:['完结']},{type:'year',value:['2024']}];
 expect(searchDetailText({subtitle:' 简介 ',metadata})).toEqual({author:'简介',pills:['分类: 冒险 / 奇幻','status: 完结']});
 expect(searchDetailText({metadata})).toEqual({author:'甲 / 乙',pills:['分类: 冒险 / 奇幻','status: 完结']});
});
