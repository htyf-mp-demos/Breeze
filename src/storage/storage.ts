import {createMMKV} from 'react-native-mmkv';
import {createBreezeStorage} from './storageFactory';
import {RecoverableBatchStorage} from '../sync/recoverableBatch';

/** 全应用共享的持久化实例；插件配置以 plugin-config: 前缀隔离。 */
export const breezeStorage = new RecoverableBatchStorage(createBreezeStorage(createMMKV));
