/** 与 HTYF appid 绑定的稳定 MMKV ID，避免与宿主和其他应用共用默认空间。 */
export const BREEZE_STORAGE_ID = 'htyfapp382645b6364f650dc1f5b85e47c7e0f6.breeze.v1';

/** 创建目标应用的持久化空间；工厂负责提供 MMKV 的 getString/set 等方法。 */
export function createBreezeStorage<T>(factory: (config: {id: string}) => T): T {
  return factory({id: BREEZE_STORAGE_ID});
}
