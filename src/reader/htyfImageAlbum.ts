import {Platform} from 'react-native';
import * as RNFS from '@dr.pogodin/react-native-fs';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import {PERMISSIONS} from 'react-native-permissions';
import jssdk from '@htyf-mp/js-sdk';
import {readerAlbumPermissions,saveReaderImageToAlbum} from './saveReaderImage';

/** SDK 的 saveImageToAlbum 先下载 URL，不能复用已解码的本地文件。 */
export function saveHtyfReaderImage(path:string):Promise<void>{
  return saveReaderImageToAlbum(path,{
    requestPermission:()=>jssdk.openPermissions({title:'相册权限',content:'请授权访问相册，以便保存图片',PERMISSIONS:readerAlbumPermissions(Platform.OS,Number(Platform.Version),{ios:PERMISSIONS.IOS.PHOTO_LIBRARY,readImages:PERMISSIONS.ANDROID.READ_MEDIA_IMAGES,readStorage:PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE,writeStorage:PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE})}),
    readHeader:async source=>new Uint8Array(await RNFS.read(source,32,0,'ArrayBuffer')),
    temporaryPath:extension=>`${jssdk.getCachesDir()}/breeze-image-${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`,
    copy:(source,destination)=>RNFS.copyFile(source,destination),
    save:async temp=>{await CameraRoll.save(`file://${temp}`,{type:'photo',...(Platform.OS==='android'?{album:'Breeze'}:{})});},
    remove:temp=>RNFS.unlink(temp),
  });
}
