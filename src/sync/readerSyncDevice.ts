import type {BatchStorage} from './recoverableBatch';

const deviceIdKey='reader:sync:device-id:v1';
/** 文件夹编辑与同步合并必须使用同一持久化设备标识。 */
export function readerSyncDeviceId(storage:BatchStorage,randomId:()=>string):string {
 let id=storage.getString(deviceIdKey);
 if(!id){id=randomId();if(!id.trim())throw new Error('同步设备标识无效');storage.set(deviceIdKey,id);}
 return id;
}
