import {breezeStorage} from '../storage/storage';
import {createPluginConfigRoutes} from './configRoutes';

/** 将指定插件的配置路由接到 Breeze 独立 MMKV；调用者负责合并其他宿主路由。 */
export function persistentPluginConfigRoutes(pluginId: string) {
  if (!pluginId.trim()) throw new Error('pluginId 不能为空');
  return createPluginConfigRoutes(breezeStorage, pluginId);
}
