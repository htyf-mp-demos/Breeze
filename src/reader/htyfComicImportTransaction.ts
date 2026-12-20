import * as RNFS from '@dr.pogodin/react-native-fs';
import {breezeStorage} from '../storage/storage';
import {htyfComicDownloadDirectories} from './htyfAssetPaths';
import {createHtyfFolderShelfStore} from './htyfFolderShelfStore';
import {parseComicImportRecord} from './comicImportRecord';
import {createComicImportTransactionIO} from './comicImportTransactionAdapter';

/** 调用方必须持有 serialOffline 锁并使用相同的下载根目录。 */
export function createHtyfComicImportTransaction(identity:{source:string;comicId:string},downloadRoot:string){
 const targets=htyfComicDownloadDirectories({root:downloadRoot,from:identity.source,comicId:identity.comicId});
 const io=createComicImportTransactionIO({identity,targets,storage:breezeStorage,files:{exists:path=>RNFS.exists(path),move:(from,to)=>RNFS.moveFile(from,to),remove:path=>RNFS.unlink(path)},commit:(after,before)=>createHtyfFolderShelfStore().saveDownloadedRecord(parseComicImportRecord(after,identity),before)});
 return {targets,io};
}
