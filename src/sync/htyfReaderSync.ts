import QuickCrypto from 'react-native-quick-crypto';
import {breezeStorage} from '../storage/storage';
import {quickCryptoBackend} from '../plugin/quickCryptoBackend';
import {quickCryptoCtrDecrypt,quickCryptoCtrEncrypt} from './quickCryptoCtr';
import {quickCryptoS3} from './quickCryptoS3';
import {S3Remote,createFetchS3Request} from './s3Remote';
import {WebDavRead,createFetchDavRequest} from './webdavRead';
import {ReaderSyncService} from './readerSyncService';

/** 组装宿主已有模块；暂不自动启动或接入设置入口。 */
export const htyfReaderSync=new ReaderSyncService({
 storage:breezeStorage,
 remote:destination=>destination.type==='webdav'
  ?new WebDavRead(destination.url,destination.username,destination.password,createFetchDavRequest())
  :new S3Remote(destination.settings,quickCryptoS3,createFetchS3Request()),
 encrypt:quickCryptoCtrEncrypt,decrypt:quickCryptoCtrDecrypt,
 checksum:bytes=>QuickCrypto.createHash('md5').update(QuickCrypto.Buffer.from(bytes)).digest('hex'),
 sha256:text=>QuickCrypto.createHash('sha256').update(text).digest('hex'),
 now:()=>Date.now(),randomId:()=>quickCryptoBackend.randomUUID(),
});
