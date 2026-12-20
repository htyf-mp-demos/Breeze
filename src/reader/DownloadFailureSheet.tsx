import React,{useState} from 'react';
import {Pressable,Text,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import BottomSheet,{BottomSheetScrollView} from '@gorhom/bottom-sheet';
import {InTreeOverlay} from '../ui/InTreeOverlay';
import {SheetBackdrop} from '../ui/SheetBackdrop';
import {useSheetDismiss} from '../ui/useSheetDismiss';

/** 长错误保留完整内容，并在有限高度内滚动。 */
export function DownloadFailureSheet({message,onClose,dark=false}:{message:string|null;onClose:()=>void;dark?:boolean}){
 const visible=message!==null,{sheet,close,onClosed}=useSheetDismiss(onClose,visible),insets=useSafeAreaInsets(),[height,setHeight]=useState(0),[header,setHeader]=useState(0),[footer,setFooter]=useState(0);
 const colors=dark?{surface:'#2b2930',text:'#e6e0e9',accent:'#d0bcff',handle:'#938f99'}:{surface:'#fdfbff',text:'#1d1b20',accent:'#6750a4',handle:'#c5beca'};
 const maxHeight=height>0&&header>0&&footer>0?Math.max(0,height*.65-header-footer-28):undefined;
 return <InTreeOverlay fullScreen visible={visible} onRequestClose={close}><View style={{flex:1}} onLayout={event=>setHeight(event.nativeEvent.layout.height)}><BottomSheet ref={sheet} accessible={false} index={0} snapPoints={['65%']} enableDynamicSizing={false} enableContentPanningGesture={false} enablePanDownToClose onClose={onClosed} backdropComponent={props=><SheetBackdrop {...props} label="关闭下载错误"/>} backgroundStyle={{backgroundColor:colors.surface,borderRadius:24}} handleIndicatorStyle={{backgroundColor:colors.handle,width:40}}><View style={{flex:1,minHeight:0}}><View onLayout={event=>setHeader(event.nativeEvent.layout.height)} style={{paddingHorizontal:24,paddingVertical:12}}><Text style={{fontSize:20,fontWeight:'600',color:colors.text}}>下载失败</Text></View><BottomSheetScrollView style={{flex:1,minHeight:0,maxHeight}} contentContainerStyle={{paddingHorizontal:24,paddingBottom:16}}><Text selectable style={{fontSize:15,color:colors.text}}>{message}</Text></BottomSheetScrollView><View onLayout={event=>setFooter(event.nativeEvent.layout.height)} style={{paddingHorizontal:24,paddingBottom:Math.max(24,insets.bottom+12),alignItems:'flex-end'}}><Pressable accessibilityRole="button" accessibilityLabel="确定" onPress={()=>close()} style={{padding:12}}><Text style={{color:colors.accent}}>确定</Text></Pressable></View></View></BottomSheet></View></InTreeOverlay>;
}
