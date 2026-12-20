import React from 'react';
import {Image,Pressable,ScrollView,Text,View,type ImageSourcePropType} from 'react-native';
import Svg,{Path} from 'react-native-svg';

const icons={
  common:'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
  download:'M5 20h14v-2H5zm7-17v9l3-3 1.4 1.4L12 15.8 7.6 10.4 9 9l2 2V3z',
  sync:'M12 4a8 8 0 0 1 7.5 5H22l-3.5 3.5L15 9h2.3A6 6 0 0 0 6 8H3.8A8 8 0 0 1 12 4zm-6.5 8L9 15.5H6.7A6 6 0 0 0 18 16h2.2A8 8 0 0 1 4.5 15H2z',
  follow:'M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5a6 6 0 0 0-5-5.9V4a1 1 0 1 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1z',
  bookmark:'M6 3h12v18l-6-4-6 4zm2 2v12.3l4-2.7 4 2.7V5z',
  settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.2 4c0-.4 0-.8-.1-1.2l1.7-1.3-1.7-3-2 .8a8 8 0 0 0-2-1.2l-.3-2.1h-3.5L12 6a8 8 0 0 0-2 1.2l-2-.8-1.7 3L8 10.8a8 8 0 0 0 0 2.4l-1.7 1.3 1.7 3 2-.8a8 8 0 0 0 2 1.2l.3 2.1h3.5l.3-2.1a8 8 0 0 0 2-1.2l2 .8 1.7-3-1.7-1.3c.1-.4.1-.8.1-1.2z',
  plugin:'M20 11h-2V7a2 2 0 0 0-2-2h-3V3h-2v2H8a2 2 0 0 0-2 2v3H4v4h2v3a2 2 0 0 0 2 2h3v2h2v-2h3a2 2 0 0 0 2-2v-2h2z',
  search:'M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-1.4 1.4l.3.3v.8l5 5 1.5-1.5zm-5 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
  chevron:'M9 6 7.6 7.4 12.2 12l-4.6 4.6L9 18l6-6z',
};
type IconName=keyof typeof icons;
function Icon({name,color='#49454f',size=24}:{name:IconName;color?:string;size?:number}){return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={icons[name]} fill={color}/></Svg>;}

/** 以源版的应用标识、分组和列表结构呈现当前已接入的入口。 */
export function MorePage({icon,onDownloads,onSync,onFollows,onBookmarks,onSettings,onPlugins,onSearch,followUpdateCount=0,showBookmarks=true,dark=false}:{icon:ImageSourcePropType;dark?:boolean;onDownloads:()=>void;onSync:()=>void;onFollows:()=>void;onBookmarks:()=>void;onSettings:()=>void;onPlugins:()=>void;onSearch:()=>void;followUpdateCount?:number;showBookmarks?:boolean}){
 const colors=dark?{text:'#e6e0e9',icon:'#cac4d0',accent:'#d0bcff'}:{text:'#1d1b20',icon:'#49454f',accent:'#6750a4'};
 const rows:ReadonlyArray<{label:string;icon:IconName;onPress:()=>void}>=[{label:'下载任务',icon:'download',onPress:onDownloads},{label:'同步',icon:'sync',onPress:onSync},{label:'追更',icon:'follow',onPress:onFollows},...(showBookmarks?[{label:'搜索书签',icon:'bookmark' as const,onPress:onBookmarks}]:[]),{label:'设置',icon:'settings',onPress:onSettings},{label:'图源管理',icon:'plugin',onPress:onPlugins},{label:'搜索漫画',icon:'search',onPress:onSearch}];
 return <ScrollView style={{flex:1,backgroundColor:dark?'#141218':'#fafafa'}} contentContainerStyle={{alignItems:'center',paddingBottom:24}}><View style={{width:'100%',maxWidth:768,paddingTop:24}}><View style={{alignItems:'center',paddingBottom:16}}><Image source={icon} style={{width:88,height:88,borderRadius:24}}/><Text style={{fontSize:24,fontWeight:'700',color:colors.text,marginTop:12}}>Breeze</Text></View><View style={{paddingTop:24,paddingBottom:8,paddingHorizontal:20,flexDirection:'row',alignItems:'center',gap:8}}><Icon name="common" color={colors.accent} size={18}/><Text style={{fontSize:13,fontWeight:'600',letterSpacing:.5,color:colors.accent}}>常用</Text></View>{rows.map(row=><Pressable key={row.label} accessibilityRole="button" accessibilityLabel={row.label} accessibilityHint={row.icon==='follow'&&followUpdateCount>0?`${followUpdateCount} 部漫画有未读更新`:undefined} onPress={row.onPress} style={{minHeight:56,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:24}}><Icon name={row.icon} color={colors.icon}/><Text style={{flex:1,fontSize:16,color:colors.text}}>{row.label}</Text>{row.icon==='follow'&&followUpdateCount>0&&<View style={{backgroundColor:dark?'#f2b8b5':'#b3261e',paddingHorizontal:8,paddingVertical:3,borderRadius:999,marginRight:-16}}><Text style={{fontSize:11,fontWeight:'800',color:dark?'#601410':'#fff'}}>{followUpdateCount>=99?'99+':'NEW'}</Text></View>}<Icon name="chevron" color={colors.icon}/></Pressable>)}</View></ScrollView>;
}
