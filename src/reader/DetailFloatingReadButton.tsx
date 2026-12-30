import React from 'react';
import { Text } from '../ui/AppText';
import { Pressable } from 'react-native';
import Svg,{Path} from 'react-native-svg';

/** 与源详情悬浮阅读入口一致，多选章节时由调用方隐藏。 */
export function DetailFloatingReadButton({dark,leftHand,hasHistory,disabled,bottomInset,leftInset,rightInset,onPress}:{dark:boolean;leftHand:boolean;hasHistory:boolean;disabled:boolean;bottomInset:number;leftInset:number;rightInset:number;onPress:()=>void}){
 const label=hasHistory?'继续阅读':'开始阅读',foreground=dark?'#eaddff':'#21005d';
 const path=hasHistory?'M13 3a9 9 0 0 0-9 9H1l3.9 3.9L9 12H6a7 7 0 1 1 2.05 4.95l-1.42 1.42A9 9 0 1 0 13 3zm-1 5v5l4.25 2.52.77-1.28-3.52-2.09V8z':'M21 5c-1.1-.35-2.3-.5-3.5-.5-2 0-4.2.4-5.5 1.5-1.3-1.1-3.5-1.5-5.5-1.5S2.3 4.9 1 6v13c1.3-1.1 3.5-1.5 5.5-1.5S10.7 17.9 12 19c1.3-1.1 3.5-1.5 5.5-1.5 1.5 0 3 .2 4.2.8.4.2.8-.1.8-.6V6c-.5-.4-1-.7-1.5-1zm-1 10.4c-.8-.2-1.7-.3-2.5-.3-1.5 0-3.6.6-4.5 1.2V7.7c.9-.6 3-1.2 4.5-1.2.8 0 1.7.1 2.5.3z';
 return <Pressable accessibilityRole="button" accessibilityLabel={`悬浮${label}`} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={{position:'absolute',bottom:16+bottomInset,...(leftHand?{left:16+leftInset}:{right:16+rightInset}),minHeight:56,paddingHorizontal:18,borderRadius:18,flexDirection:'row',alignItems:'center',gap:8,backgroundColor:dark?'#4f378b':'#eaddff',opacity:disabled?0.5:1,elevation:3,shadowColor:'#000',shadowOpacity:0.18,shadowRadius:4,shadowOffset:{width:0,height:2}}}><Svg width={20} height={20} viewBox="0 0 24 24"><Path d={path} fill={foreground}/></Svg><Text style={{color:foreground,fontSize:14,fontWeight:'600'}}>{label}</Text></Pressable>;
}
