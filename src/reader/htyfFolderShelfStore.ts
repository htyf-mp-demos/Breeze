import {breezeStorage} from '../storage/storage';
import {quickCryptoBackend} from '../plugin/quickCryptoBackend';
import {FolderShelfStore} from './folderShelfStore';
import {readerSyncDeviceId} from '../sync/readerSyncDevice';

/** 图源下载和书架操作共用同一设备身份。 */
export function createHtyfFolderShelfStore():FolderShelfStore {
 const id=readerSyncDeviceId(breezeStorage,()=>quickCryptoBackend.randomUUID());
 return new FolderShelfStore(breezeStorage,id,()=>quickCryptoBackend.randomUUID());
}
