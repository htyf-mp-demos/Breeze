import {installCloudPlugin} from '../src/plugin/cloudCatalog';
import {installPluginFromUrl} from '../src/plugin/pluginRegistry';
jest.mock('../src/plugin/pluginRegistry',()=>({installPluginFromUrl:jest.fn()}));
const item={id:'source',name:'再漫画',repo:'x',description:'',version:'1',npmName:'source',updateUrl:''};
beforeEach(()=>installPluginFromUrl.mockReset());
test('自动安装期间手动安装同一图源时保留已有脚本及停用状态',async()=>{
 const existing={id:'source',name:'手动安装',version:'2',bundle:'manual',enabled:false,sourceUrl:'local'};
 const registry={get:jest.fn(()=>existing)};
 installPluginFromUrl.mockRejectedValueOnce(new Error('图源已存在'));
 const result=await installCloudPlugin({item,registry,inspect:async()=>({uuid:'source'}),builtinIds:[],replaceExisting:false});
 expect(result).toBe(existing);expect(installPluginFromUrl).toHaveBeenCalledTimes(1);
 expect(installPluginFromUrl.mock.calls[0][0].replace).toBe(false);
});
test('自动安装失败而无并发安装时仍报告错误',async()=>{
 const registry={get:()=>null};installPluginFromUrl.mockRejectedValue(new Error('网络错误'));
 await expect(installCloudPlugin({item,registry,inspect:async()=>({uuid:'source'}),builtinIds:[],replaceExisting:false})).rejects.toThrow('网络错误');
});
test('用户手动更新仍允许替换已有图源',async()=>{
 const existing={id:'source',enabled:false};installPluginFromUrl.mockResolvedValueOnce(existing);
 await installCloudPlugin({item,registry:{get:()=>existing},inspect:async()=>({uuid:'source'}),builtinIds:[]});
 expect(installPluginFromUrl.mock.calls[0][0].replace).toBe(true);
});
