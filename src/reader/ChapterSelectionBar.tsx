import React,{useEffect,useRef} from 'react';
import {Animated,Easing,Pressable,ScrollView,Text,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {detailTheme} from './detailTheme';

/** 覆盖在章节列表上方的多选操作，离开选择时播放退出动画。 */
export function ChapterSelectionBar({visible,dark,count,total,busy,onCancel,onToggleAll,onDownload,onDelete,canDownload,canDelete,bottomInset=0}:{bottomInset?:number;visible:boolean;dark:boolean;count:number;total:number;busy:boolean;onCancel:()=>void;onToggleAll:()=>void;onDownload:()=>void;onDelete:()=>void;canDownload:boolean;canDelete:boolean}){
 const motion=useRef(new Animated.Value(visible?1:0)).current,colors=detailTheme(dark);
 useEffect(()=>{const animation=Animated.timing(motion,{toValue:visible?1:0,duration:visible?220:160,easing:Easing.out(Easing.cubic),useNativeDriver:true});animation.start();return()=>animation.stop();},[motion,visible]);
 const icon=(label:string,path:string,action:()=>void,disabled=false)=><Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={action} style={{width:44,height:44,alignItems:'center',justifyContent:'center',opacity:disabled?0.38:1}}><Svg width={22} height={22} viewBox="0 0 24 24"><Path d={path} fill={colors.text}/></Svg></Pressable>;
 return <Animated.View pointerEvents={visible?'box-none':'none'} style={{position:'absolute',left:8,right:8,bottom:8+bottomInset,alignItems:'center',opacity:motion,transform:[{translateY:motion.interpolate({inputRange:[0,1],outputRange:[36,0]})}]}}><View style={{maxWidth:520,maxHeight:60,borderRadius:12,backgroundColor:dark?'#2b2930':'#fdfbff',elevation:4,shadowColor:'#000',shadowOpacity:0.18,shadowRadius:5,shadowOffset:{width:0,height:2}}}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{alignItems:'center',paddingHorizontal:4,paddingVertical:6}}>
 {icon('取消选择','M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',onCancel,busy)}<Text accessibilityLabel={`已选择 ${count} 章`} style={{color:colors.text,marginHorizontal:4}}>{`已选择 ${count} 章`}</Text>
 {icon(total>0&&count===total?'取消全选':'全选','M3 3h4v2H5v2H3zm6 0h6v2H9zm8 0h4v4h-2V5h-2zM3 9h2v6H3zm16 0h2v6h-2zM3 17h2v2h2v2H3zm6 2h6v2H9zm10-2h2v4h-4v-2h2zM7 7h10v10H7z',onToggleAll,busy||total===0)}
 {icon('下载已选','M5 20h14v-2H5zm7-3 5-5-1.41-1.41L13 13.17V3h-2v10.17l-2.59-2.58L7 12z',onDownload,busy||!canDownload)}
 {icon('删除已选下载','M16 9v10H8V9h8m-1.5-6h-5l-1 1H5v2h14V4h-3.5zM6 7v12c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7z',onDelete,busy||!canDelete)}
 </ScrollView></View></Animated.View>;
}
