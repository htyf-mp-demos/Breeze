import {initialHomeSource,saveHomeSource} from '../src/plugin/homeSourceMemory';
const make=()=>{const data=new Map();return {getString:key=>data.get(key),set:(key,value)=>data.set(key,value)};};
const plugin=(id,enabled)=>({id,enabled,name:id,version:'1',bundle:'script',sourceUrl:''});
test('首页记忆所选图源，停用或删除后回退到启用的内置图源',()=>{const store=make();expect(initialHomeSource(store,[],['a','b'],'a')).toBe('a');saveHomeSource(store,' external ');expect(initialHomeSource(store,[plugin('external',true)],['a','b'],'a')).toBe('external');expect(initialHomeSource(store,[plugin('external',false),plugin('a',false)],['a','b'],'a')).toBe('b');expect(initialHomeSource(store,[],['a','b'],'a')).toBe('a');});
test('内置图源停用时不会从历史选择恢复',()=>{const store=make();saveHomeSource(store,'a');expect(initialHomeSource(store,[plugin('a',false)],['a','b'],'a')).toBe('b');});

test('没有内置图源时仅选择用户启用的图源，无可用图源则为空',()=>{const store=make();saveHomeSource(store,'old');expect(initialHomeSource(store,[],[],'' )).toBe('');expect(initialHomeSource(store,[plugin('old',false),plugin('new',true)],[],'' )).toBe('new');});

test('没有已记住的选择时优先默认源，明确选择或停用仍然生效',()=>{const store=make(),items=[plugin('other',true),plugin('default',true)];expect(initialHomeSource(store,items,[],'','default')).toBe('default');saveHomeSource(store,'other');expect(initialHomeSource(store,items,[],'','default')).toBe('other');const fresh=make();expect(initialHomeSource(fresh,[plugin('other',true),plugin('default',false)],[],'','default')).toBe('other');});
