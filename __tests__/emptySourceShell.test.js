import {BIKA_PLUGIN_ID,JM_PLUGIN_ID,getBuiltinBundle} from '../src/plugin/builtinPlugins';
import {PluginRegistry} from '../src/plugin/pluginRegistry';

test('空壳不内置图源，已由用户安装的图源仍能从注册表读取',()=>{
 const values=new Map();
 const registry=new PluginRegistry({getString:key=>values.get(key),set:(key,value)=>values.set(key,value)});
 expect(getBuiltinBundle(BIKA_PLUGIN_ID)).toBe('');
 expect(getBuiltinBundle(JM_PLUGIN_ID)).toBe('');
 expect(registry.list()).toEqual([]);
 registry.save({id:BIKA_PLUGIN_ID,name:'自行安装',version:'1',bundle:'script',enabled:true,sourceUrl:'https://example.com/source.js'});
 expect(registry.get(BIKA_PLUGIN_ID)?.enabled).toBe(true);
});
