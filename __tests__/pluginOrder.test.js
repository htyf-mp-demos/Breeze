import {PluginRegistry} from '../src/plugin/pluginRegistry';
import {movePluginOrder} from '../src/plugin/pluginOrder';
const storage=()=>{const values=new Map();return {getString:key=>values.get(key),set:(key,value)=>values.set(key,value)};};
const plugin=id=>({id,name:id,version:'1',bundle:'script',enabled:true,sourceUrl:''});

test('应用顺序后各图源按用户顺序排列，新安装图源追加，重置恢复安装顺序',()=>{
 const db=storage(),registry=new PluginRegistry(db);['a','b','c'].forEach(id=>registry.save(plugin(id)));
 registry.reorder(['c','a','a','missing']);expect(registry.list().map(item=>item.id)).toEqual(['c','a','b']);
 registry.save(plugin('d'));expect(registry.list().map(item=>item.id)).toEqual(['c','a','b','d']);
 registry.save({...plugin('a'),version:'2'},true);expect(registry.list().map(item=>item.id)).toEqual(['c','a','b','d']);
 registry.resetOrder();expect(registry.list().map(item=>item.id)).toEqual(['a','b','c','d']);
});
test('卸载时清除旧排序，重装图源不会继承旧位置',()=>{
 const db=storage(),registry=new PluginRegistry(db);['a','b','c'].forEach(id=>registry.save(plugin(id)));registry.reorder(['c','a','b']);
 registry.remove('c');registry.save(plugin('c'));expect(registry.list().map(item=>item.id)).toEqual(['a','b','c']);
});
test('拖动移动正确保留其他图源顺序，越界限制在列表内',()=>{
 expect(movePluginOrder(['a','b','c','d'],'b',3)).toEqual(['a','c','d','b']);
 expect(movePluginOrder(['a','b','c','d'],'d',-3)).toEqual(['d','a','b','c']);
 expect(movePluginOrder(['a','b'],'missing',0)).toEqual(['a','b']);
});
