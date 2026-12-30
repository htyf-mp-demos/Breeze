import React,{useEffect,useState} from 'react';
import { Text } from '../ui/AppText';
import { Pressable, ScrollView, StatusBar, Switch, View } from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import BottomSheet from '@gorhom/bottom-sheet';
import {breezeStorage} from '../storage/storage';
import {InTreeOverlay} from '../ui/InTreeOverlay';
import {SheetBackdrop} from '../ui/SheetBackdrop';
import {useSheetDismiss} from '../ui/useSheetDismiss';
import {readShelfHome,saveShelfHome,remembersShelfSort,setRemembersShelfSort,type ShelfHome,type ShelfSortMode} from './shelfSortSettings';

const homes:readonly [ShelfHome,string][]=[['favorites','收藏'],['history','历史'],['downloads','下载']];
const options:readonly [ShelfSortMode,string,string][]=[['favorite','收藏记忆排序','开启后，收藏页会记住你最后一次选择的排序'],['history','历史记忆排序','开启后，历史页会记住你最后一次选择的排序'],['download','下载记忆排序','开启后，下载页会记住你最后一次选择的排序']];
const label=(value:ShelfHome)=>homes.find(([key])=>key===value)?.[1]??'收藏';

function HomeSheet({visible,value,onSelect,onClose,dark}:{visible:boolean;value:ShelfHome;onSelect:(value:ShelfHome)=>void;onClose:()=>void;dark:boolean}){
 const {sheet,close,onClosed}=useSheetDismiss(onClose,visible);
 const colors=dark?{surface:'#2b2930',text:'#e6e0e9',accent:'#d0bcff',handle:'#938f99'}:{surface:'#fdfbff',text:'#1d1b20',accent:'#6750a4',handle:'#c5beca'};
 return <InTreeOverlay fullScreen visible={visible} onRequestClose={close}><View style={{flex:1}}><BottomSheet ref={sheet} accessible={false} index={0} snapPoints={['42%']} enableDynamicSizing={false} enablePanDownToClose onClose={onClosed} backdropComponent={props=><SheetBackdrop {...props} label="关闭书架首页选择"/>} backgroundStyle={{backgroundColor:colors.surface,borderRadius:24}} handleIndicatorStyle={{backgroundColor:colors.handle,width:40}}><View style={{flex:1,paddingHorizontal:24}}><Text style={{fontSize:20,fontWeight:'600',color:colors.text,marginVertical:12}}>书架首页</Text>{homes.map(([key,name])=><Pressable key={key} accessibilityRole="radio" accessibilityLabel={name} accessibilityState={{checked:value===key}} onPress={()=>close(()=>onSelect(key))} style={{minHeight:52,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{fontSize:16,color:colors.text}}>{name}</Text>{value===key&&<Text style={{color:colors.accent}}>✓</Text>}</Pressable>)}<Pressable accessibilityRole="button" accessibilityLabel="取消" onPress={()=>close()} style={{alignSelf:'flex-end',padding:12}}><Text style={{color:colors.accent}}>取消</Text></Pressable></View></BottomSheet></View></InTreeOverlay>;
}

/** 源书架设置页；选择首页与三个排序开关分别持久化。 */
export function BookshelfSettingsScreen({onBack,dark=false,focused=true}:{onBack:()=>void;dark?:boolean;focused?:boolean}){
 const [home,setHome]=useState(()=>readShelfHome(breezeStorage));
 const [remember,setRemember]=useState(()=>({favorite:remembersShelfSort(breezeStorage,'favorite'),history:remembersShelfSort(breezeStorage,'history'),download:remembersShelfSort(breezeStorage,'download')}));
 const [selecting,setSelecting]=useState(false);
 const colors=dark?{background:'#141218',text:'#e6e0e9',secondary:'#cac4d0',accent:'#d0bcff',border:'#49454f',card:'#36343b'}:{background:'#faf8fc',text:'#1d1b20',secondary:'#49454f',accent:'#6750a4',border:'#e7e0eb',card:'#efebf2'};
 useEffect(()=>{if(focused)StatusBar.setBarStyle(dark?'light-content':'dark-content');},[dark,focused]);
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['top','bottom']}><View style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:16,gap:16}}><Pressable accessibilityRole="button" accessibilityLabel="返回" onPress={onBack} style={{minHeight:44,justifyContent:'center'}}><Text style={{color:colors.accent,fontSize:16}}>‹ 返回</Text></Pressable><Text style={{fontSize:18,fontWeight:'600',color:colors.text}}>书架设置</Text></View><ScrollView contentContainerStyle={{alignItems:'center',paddingBottom:32}}><View style={{width:'100%',maxWidth:768}}><Text style={{fontSize:13,fontWeight:'600',color:colors.accent,paddingTop:24,paddingBottom:8,paddingHorizontal:20}}>书架设置</Text><View style={{minHeight:72,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:16,borderBottomWidth:0.3,borderBottomColor:colors.border}}><View style={{width:24,alignItems:'center'}}><Text style={{fontSize:22,color:colors.secondary}}>⌂</Text></View><View style={{flex:1}}><Text style={{fontSize:16,color:colors.text}}>书架首页</Text><Text style={{fontSize:14,color:colors.secondary,marginTop:4}}>选择书架默认展示的标签</Text></View><Pressable accessibilityRole="button" accessibilityLabel="选择书架首页" accessibilityValue={{text:label(home)}} onPress={()=>setSelecting(true)} style={{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderRadius:12,backgroundColor:colors.card}}><Text style={{color:colors.text}}>{label(home)} ▾</Text></Pressable></View>{options.map(([mode,title,subtitle],index)=><View key={mode} style={{minHeight:72,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:16,borderBottomWidth:index<options.length-1?0.3:0,borderBottomColor:colors.border}}><View style={{width:24,alignItems:'center'}}><Text style={{fontSize:20,color:colors.secondary}}>{mode==='favorite'?'♡':mode==='history'?'◷':'↓'}</Text></View><View style={{flex:1,paddingVertical:12}}><Text style={{fontSize:16,color:colors.text}}>{title}</Text><Text style={{fontSize:14,color:colors.secondary,marginTop:4}}>{subtitle}</Text></View><Switch accessibilityLabel={title} trackColor={{true:colors.accent}} value={remember[mode]} onValueChange={value=>{setRemembersShelfSort(breezeStorage,mode,value);setRemember(current=>({...current,[mode]:value}));}}/></View>)}</View></ScrollView><HomeSheet visible={selecting} value={home} dark={dark} onClose={()=>setSelecting(false)} onSelect={value=>{saveShelfHome(breezeStorage,value);setHome(value);setSelecting(false);}}/></SafeAreaView>;
}
