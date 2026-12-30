import React,{useState} from 'react';
import BottomSheet,{BottomSheetScrollView} from '@gorhom/bottom-sheet';
import { Text } from '../ui/AppText';
import { Pressable, View, useWindowDimensions } from 'react-native';
import {InTreeOverlay} from '../ui/InTreeOverlay';
import {useSheetDismiss} from '../ui/useSheetDismiss';
import {SheetBackdrop} from '../ui/SheetBackdrop';
import {ReaderSettingsTheme,useReaderSettingsPalette} from './readerSettingsTheme';
import type {PreloadSettings} from './preloadSettings';

/** 与原版一致，将预加载数量限制为可直接选择的离散值。 */
export function PreloadSettingsSection({settings,onChange,bottomInset=0,leftInset=0,rightInset=0}:{settings:PreloadSettings;onChange:(patch:Partial<PreloadSettings>)=>void;bottomInset?:number;leftInset?:number;rightInset?:number}) {
 const palette=useReaderSettingsPalette();
 const [open,setOpen]=useState<'images'|'chapters'|null>(null);
 const {height}=useWindowDimensions();
 const {sheet,close,onClosed}=useSheetDismiss(()=>setOpen(null),!!open);
 const fields=[{key:'images' as const,title:'预加载图片数量',subtitle:'提前下载当前阅读位置之后的图片',values:[2,3,4,5,6,7,8,9,10]},{key:'chapters' as const,title:'预加载章节数量',subtitle:'提前加载后续章节信息',values:[1,2,3]}];
 const selected=fields.find(field=>field.key===open);
 return <View style={{flexBasis:'100%',gap:8}}><Text style={{fontSize:14,fontWeight:'700',color:palette.text,marginTop:8}}>预加载</Text>{fields.map(field=><Pressable key={field.key} accessibilityRole="button" accessibilityLabel={field.title} accessibilityValue={{text:String(settings[field.key])}} onPress={()=>setOpen(field.key)} style={{minHeight:64,padding:12,borderRadius:16,borderWidth:1,borderColor:palette.border,backgroundColor:palette.card,flexDirection:'row',alignItems:'center',gap:10}}><View style={{flex:1}}><Text style={{fontSize:14,fontWeight:'600',color:palette.text}}>{field.title}</Text><Text style={{fontSize:12,color:palette.secondary,marginTop:3}}>{field.subtitle}</Text></View><Text style={{fontSize:14,color:palette.secondary}}>{settings[field.key]}　▾</Text></Pressable>)}
  <InTreeOverlay fullScreen visible={!!selected} onRequestClose={close}><ReaderSettingsTheme.Provider value={palette}><View style={{flex:1}}><BottomSheet ref={sheet} backdropComponent={props=><SheetBackdrop {...props} opacity={0.35} label="关闭预加载选项"/>} accessible={false} index={0} enableDynamicSizing maxDynamicContentSize={Math.max(160,height*.7)} enablePanDownToClose onClose={onClosed} backgroundStyle={{backgroundColor:palette.surface,borderRadius:24}} handleIndicatorStyle={{backgroundColor:palette.handle,width:40}}><BottomSheetScrollView contentContainerStyle={{paddingLeft:leftInset+16,paddingRight:rightInset+16,paddingTop:8,paddingBottom:Math.max(20,bottomInset+12)}}><Text style={{fontSize:16,fontWeight:'700',color:palette.text,marginBottom:8}}>{selected?.title}</Text>{selected?.values.map(value=><Pressable key={value} accessibilityRole="radio" accessibilityLabel={String(value)} accessibilityState={{checked:settings[selected.key]===value}} onPress={()=>{onChange({[selected.key]:value});close();}} style={{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderRadius:8,backgroundColor:settings[selected.key]===value?palette.selected:'transparent'}}><Text style={{color:palette.text,fontSize:16}}>{value}</Text></Pressable>)}</BottomSheetScrollView></BottomSheet></View></ReaderSettingsTheme.Provider></InTreeOverlay>
 </View>;
}
