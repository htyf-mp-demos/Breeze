import React from 'react';
import { Text } from '../ui/AppText';
import { Image, Pressable, View } from 'react-native';

/** 仅在图片成功解码后允许预览；详情页的可恢复错误支持点按重试。 */
export function CoverImage({uri,status,width,height,borderRadius,onLoad,onError,onPreview,previewLabel,onRetry,errorMessage,resizeMode='cover'}:{uri:string;status:'loading'|'ready'|'error'|'missing';width:number;height:number;borderRadius:number;onLoad:()=>void;onError:()=>void;onPreview?:(uri:string)=>void;previewLabel?:string;onRetry?:()=>void;errorMessage?:string;resizeMode?:'cover'|'contain'}){
 const content=<View style={{width,height,borderRadius,overflow:'hidden',backgroundColor:'#ece9ef',alignItems:'center',justifyContent:'center'}}>{uri&&status!=='error'&&status!=='missing'?<Image source={{uri}} style={{width,height}} resizeMode={resizeMode} onLoad={onLoad} onError={onError}/>:<Text style={{color:'#777',fontSize:12}}>{status==='loading'?'加载中':status==='error'&&onRetry?(errorMessage||'加载失败，点击重试'):'暂无封面'}</Text>}</View>;
 if(!onPreview)return content;
 const enabled=status==='ready'||status==='error'&&!!onRetry;
 return <Pressable accessibilityRole="button" accessibilityLabel={status==='error'?'重试加载封面':previewLabel??'查看漫画封面'} accessibilityState={{disabled:!enabled}} disabled={!enabled} onPress={()=>{if(status==='ready')onPreview(uri);else if(status==='error')onRetry?.();}}>{content}</Pressable>;
}
