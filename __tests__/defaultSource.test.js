import {DEFAULT_SOURCE_ID,initializeDefaultSource} from '../src/plugin/defaultSource';

const fixture=()=>{
 const values=new Map(),items=[];
 const options={store:{getString:key=>values.get(key),set:(key,value)=>values.set(key,value)},registry:{list:()=>items},fetchCatalog:jest.fn(async()=>[{id:DEFAULT_SOURCE_ID,name:'再漫画'}]),install:jest.fn(async item=>{items.push({...item,enabled:true});})};
 return {options,items};
};
test('首次从云端安装再漫画，删除后不自动恢复',async()=>{
 const {options,items}=fixture();await initializeDefaultSource(options);
 expect(options.install).toHaveBeenCalledTimes(1);items.length=0;
 await initializeDefaultSource(options);expect(options.install).toHaveBeenCalledTimes(1);
});
test('已有再漫画时保留用户停用状态',async()=>{
 const {options,items}=fixture();items.push({id:DEFAULT_SOURCE_ID,enabled:false});
 await initializeDefaultSource(options);expect(options.install).not.toHaveBeenCalled();expect(options.fetchCatalog).not.toHaveBeenCalled();
});
test('安装失败后允许重试且保留其他已安装源',async()=>{
 const {options,items}=fixture();items.push({id:'other',enabled:true});options.install.mockRejectedValueOnce(new Error('网络错误'));
 await expect(initializeDefaultSource(options)).rejects.toThrow('网络错误');
 await initializeDefaultSource(options);expect(items.map(x=>x.id)).toEqual(['other',DEFAULT_SOURCE_ID]);
});
