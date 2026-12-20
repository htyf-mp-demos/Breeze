import React from 'react';
import {ActivityIndicator,Pressable,Text,View} from 'react-native';
import Svg,{Circle,Path} from 'react-native-svg';
import {detailTheme} from './detailTheme';
import {detailHistoryText,type DetailHistory} from './detailHistoryText';
import type {OnlineChapter} from './chapterAdapter';

type Item={label:string;active:boolean;disabled?:boolean;path:string;onPress:()=>void;onLongPress?:()=>void};
const icons={heart:'M12 21.35 10.55 20.03C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09A6.04 6.04 0 0 1 16.5 3C19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z',star:'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',cloud:'M19.35 10.04A7.5 7.5 0 0 0 5.26 8.58 6 6 0 0 0 6 20h13a5 5 0 0 0 .35-9.96z',comment:'M21 6h-2V3H3v14h3v4l4-4h9v-2h2z M5 5h12v10H9l-1 1v-1H5z',follow:'M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5a6 6 0 0 0-5-5.91V4a1 1 0 0 0-2 0v1.09A6 6 0 0 0 6 11v5l-2 2v1h16v-1z'};
/** 详情操作使用与源版相近的卡片布局；所有状态和业务回调由页面管理。 */
export function DetailOperationCards({favorite,cloudFavorite,following,liked,likeCount,commentsCount,busy,onFavorite,onFavoriteFolders,onCloudFavorite,onFollow,onLike,onComments,dark=false}:{dark?:boolean;favorite:boolean;cloudFavorite:boolean;following:boolean;liked:boolean;likeCount:number;commentsCount:number;busy:boolean;onFavorite:()=>void;onFavoriteFolders?:()=>void;onCloudFavorite:()=>void;onFollow:()=>void;onLike:()=>void;onComments:()=>void}){
 const colors=detailTheme(dark);
 const items:Item[]=[{label:`评论 ${commentsCount}`,active:false,path:icons.comment,onPress:onComments},{label:`点赞 ${likeCount}`,active:liked,disabled:busy,path:icons.heart,onPress:onLike},{label:favorite?'已收藏':'本地收藏',active:favorite,disabled:busy,path:icons.star,onPress:onFavorite,onLongPress:onFavoriteFolders},{label:cloudFavorite?'已云收藏':'云端收藏',active:cloudFavorite,disabled:busy,path:icons.cloud,onPress:onCloudFavorite},{label:following?'取消追更':'追更',active:following,disabled:busy,path:icons.follow,onPress:onFollow}];
 return <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{items.map(item=><Pressable key={item.label} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{disabled:!!item.disabled,selected:item.active}} disabled={item.disabled} onPress={item.onPress} onLongPress={item.onLongPress} style={{minWidth:'47%',flexGrow:1,flexBasis:'47%',minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,borderRadius:12,backgroundColor:dark?(item.active?colors.selected:colors.card):(item.active?'#ece4f7':'#f3f0f6'),opacity:item.disabled?0.45:1,paddingHorizontal:10,paddingVertical:11}}><Svg width={20} height={20} viewBox="0 0 24 24"><Path d={item.path} fill={dark?(item.active?colors.text:colors.secondary):(item.active?'#6750a4':'#49454f')}/></Svg><Text numberOfLines={1} style={{fontSize:14,fontWeight:'700',color:dark?(item.active?colors.text:colors.secondary):(item.active?'#6750a4':'#25212a')}}>{item.label}</Text></Pressable>)}</View>;
}

/** 阅读入口与章节进度放在独立卡片，便于直接续读。 */
export function DetailReadCard({history,chapters=[],disabled,onPress,dark=false}:{dark?:boolean;history?:DetailHistory|null;chapters?:readonly OnlineChapter[];disabled?:boolean;onPress:()=>void}){
 const colors=detailTheme(dark);
 return <Pressable accessibilityRole="button" accessibilityLabel={history?`继续阅读 ${history.chapterTitle} 第 ${Math.max(1,history.pageIndex-1)} 页`:'开始阅读'} accessibilityHint={history?detailHistoryText(history,chapters):undefined} disabled={disabled} onPress={onPress} style={{paddingHorizontal:14,paddingVertical:12,borderWidth:1,borderColor:dark?colors.border:'#d4c5e7',borderRadius:12,backgroundColor:dark?colors.card:'#f2ecf9',flexDirection:'row',alignItems:'center',gap:10,opacity:disabled?0.45:1}}><View style={{width:34,height:34,borderRadius:9,backgroundColor:dark?colors.selected:'#e7dcf3',alignItems:'center',justifyContent:'center'}}><Svg width={18} height={18} viewBox="0 0 24 24"><Path fill={dark?colors.accent:'#6750a4'} d="M13 3a9 9 0 0 0-9 9H1l3.9 3.9L9 12H6a7 7 0 1 1 2.05 4.95l-1.42 1.42A9 9 0 1 0 13 3zm-1 5v5l4.25 2.52.77-1.28-3.52-2.09V8z"/></Svg></View><View style={{flex:1}}><Text style={{color:dark?colors.accent:'#6750a4',fontSize:12,fontWeight:'800'}}>{history?'阅读历史':'阅读漫画'}</Text><Text style={{color:dark?colors.text:'#26212b',fontSize:14,fontWeight:'700',marginTop:2}}>{history?detailHistoryText(history,chapters):'从第一章开始'}</Text></View><Text style={{color:dark?colors.accent:'#6750a4',fontWeight:'700'}}>{history?'继续阅读':'开始阅读'} ›</Text></Pressable>;
}

export type DetailChapterStatus='available'|'queued'|'downloading'|'failed'|'downloaded';

/** 章节动作保留文字无障碍标签，图标对应下载队列状态。 */
function ChapterStatusIcon({status,progress,color,error}:{status:DetailChapterStatus;progress?:number;color:string;error:string}){
 if(status==='downloading'){
  if(progress===undefined||!Number.isFinite(progress))return <ActivityIndicator size="small" color={color}/>;
  const fraction=Math.max(0,Math.min(1,progress)),circumference=2*Math.PI*9;
  return <Svg width={20} height={20} viewBox="0 0 20 20"><Circle cx={10} cy={10} r={9} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={2}/><Circle cx={10} cy={10} r={9} fill="none" stroke={color} strokeWidth={2} strokeDasharray={`${circumference*fraction} ${circumference}`} rotation={-90} origin="10,10"/></Svg>;
 }
 const paths={available:'M5 20h14v-2H5v2zm7-3 5-5-1.41-1.41L13 13.17V3h-2v10.17l-2.59-2.58L7 12l5 5z',queued:'M6 2v6h.01L10 12l-3.99 4.01L6 22h12v-5.99L14 12l4-3.99V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm-4-5-4-4V4h8v3.5l-4 4z',failed:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm-1-5h2v2h-2zm0-8h2v6h-2z',downloaded:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 15-5-5 1.41-1.41L11 14.17l5.59-5.58L18 10l-7 7z'};
 return <Svg width={20} height={20} viewBox="0 0 24 24"><Path d={paths[status]} fill={status==='failed'?error:color}/></Svg>;
}

export function DetailChapterRow({number,title,selected,selecting,disabled,actionLabel,actionDisabled,onOpen,onLongPress,onAction,dark=false,status='available',progress}:{dark?:boolean;number:number;title:string;selected:boolean;selecting:boolean;disabled:boolean;actionLabel:string;actionDisabled:boolean;onOpen:()=>void;onLongPress:()=>void;onAction:()=>void;status?:DetailChapterStatus;progress?:number}){
 const colors=detailTheme(dark),displayTitle=title.trim()||String(number);
 return <View style={{minHeight:56,marginBottom:10,paddingHorizontal:14,borderRadius:8,backgroundColor:dark?(selected?colors.selected:colors.card):(selected?'#e9e0f5':'#f0edf4'),borderWidth:selected?1:0,borderColor:dark?colors.border:'#bdaed3',flexDirection:'row',alignItems:'center'}}><Pressable accessibilityRole="button" accessibilityLabel={`${displayTitle}${selected?'，已选择':''}`} accessibilityState={{selected,disabled}} disabled={disabled} onPress={onOpen} onLongPress={onLongPress} style={{minHeight:56,flex:1,flexDirection:'row',alignItems:'center',gap:12}}>{selecting&&<Text style={{fontSize:18,color:dark?colors.accent:'#6750a4'}}>{selected?'●':'○'}</Text>}<Text style={{color:dark?colors.accent:'#6750a4',fontWeight:'700',fontSize:14}}>{number}</Text><Text numberOfLines={1} style={{flex:1,color:dark?colors.text:'#25212a',fontSize:15,fontWeight:'600'}}>{displayTitle}</Text></Pressable>{!selecting&&<Pressable accessibilityRole="button" accessibilityLabel={actionLabel} accessibilityState={{disabled:actionDisabled}} disabled={actionDisabled} onPress={onAction} style={{width:32,height:44,alignItems:'center',justifyContent:'center',opacity:actionDisabled?0.4:1}}><ChapterStatusIcon status={status} progress={progress} color={status==='available'||status==='queued'?colors.secondary:colors.accent} error={colors.error}/></Pressable>}</View>;
}
