import React from 'react';
import { Text } from '../ui/AppText';
import { View } from 'react-native';
import Svg,{Defs,LinearGradient,Rect,Stop} from 'react-native-svg';

/** 渐变随标题行数增高，与源卡片的标题容器尺寸一致。 */
export function ComicTitleOverlay({title}:{title:string}){
 return <View pointerEvents="none" style={{position:'absolute',bottom:0,left:0,right:0,paddingTop:20,paddingBottom:5,paddingHorizontal:5}}>
  <View style={{position:'absolute',top:0,bottom:0,left:0,right:0}}><Svg width="100%" height="100%"><Defs><LinearGradient id="comic-title-gradient" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000" stopOpacity="0"/><Stop offset="0.7" stopColor="#000" stopOpacity="0.7"/></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#comic-title-gradient)"/></Svg></View>
  <Text numberOfLines={3} style={{fontSize:12,fontWeight:'500',color:'#fff',textShadowColor:'rgba(0,0,0,0.5)',textShadowOffset:{width:0,height:1},textShadowRadius:2}}>{title}</Text>
 </View>;
}
