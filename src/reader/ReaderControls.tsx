import React,{useEffect,useMemo,useRef,useState} from 'react';
import BottomSheet,{BottomSheetScrollView} from '@gorhom/bottom-sheet';
import {Pressable,Switch,Text,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {InTreeOverlay} from '../ui/InTreeOverlay';
import {useSheetDismiss} from '../ui/useSheetDismiss';
import {SheetBackdrop} from '../ui/SheetBackdrop';
import {ReaderSettingsTheme,readerSettingsPalettes,useReaderSettingsPalette} from './readerSettingsTheme';
const paths={previous:'M6 18h2V6H6v12zm3.5-6 8.5 6V6z',home:'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',list:'M4 5h2v2H4zm4 0h12v2H8zM4 11h2v2H4zm4 0h12v2H8zM4 17h2v2H4zm4 0h12v2H8z',settings:'M3 17v2h6v-2H3zm0-6v2h10v-2H3zm0-6v2h14V5H3zm16 10v2h-7v2h7v2h2v-6h-2zm-4-6v2h6v2h-6v2h-2V9zm4-6v2h-5v2h5v2h2V3z',next:'M16 6h2v12h-2zM6 18l8.5-6L6 6z'};
type Item={label:string;icon:keyof typeof paths;disabled?:boolean;onPress:()=>void};
export function ReaderControlBar({busy,hasPrevious,hasNext,onPrevious,onHome,onChapters,onSettings,onNext,children,dark=false,bottomInset=0}:{busy:boolean;hasPrevious:boolean;hasNext:boolean;onPrevious:()=>void;onHome:()=>void;onChapters:()=>void;onSettings:()=>void;onNext:()=>void;children:React.ReactNode;dark?:boolean;bottomInset?:number}){
 const colors=dark?{primary:'rgba(79,55,139,.76)',secondary:'rgba(74,68,88,.72)',slider:'rgba(54,52,59,.9)',text:'#e8def8'}:{primary:'rgba(233,221,247,.76)',secondary:'rgba(232,222,248,.72)',slider:'rgba(236,230,240,.9)',text:'#1d192b'};
 const {width,height}=useWindowDimensions(),compact=width>=600&&height<=600,wide=width>=840;
 const items:Item[]=[{label:'上一章',icon:'previous',disabled:busy||!hasPrevious,onPress:onPrevious},{label:'返回首页',icon:'home',onPress:onHome},{label:'章节目录',icon:'list',disabled:busy,onPress:onChapters},{label:'阅读设置',icon:'settings',onPress:onSettings},{label:'下一章',icon:'next',disabled:busy||!hasNext,onPress:onNext}];
 const buttons=<View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:Math.max(0,Math.min(10,(width-260)/4))}}>{items.map(item=><Pressable key={item.label} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{disabled:!!item.disabled}} disabled={item.disabled} onPress={item.onPress} style={{width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:item.icon==='previous'||item.icon==='next'?colors.secondary:colors.primary,opacity:item.disabled?.4:1}}><Svg width={24} height={24} viewBox="0 0 24 24"><Path d={paths[item.icon]} fill={colors.text}/></Svg></Pressable>)}</View>;
 const slider=<View style={{height:52,paddingHorizontal:12,borderRadius:18,backgroundColor:colors.slider,flexDirection:'row',alignItems:'center',...(compact?{flex:1,marginLeft:12}:{width:'100%',marginTop:12,maxWidth:wide?Math.min(980,Math.max(560,width*(width>=1200?.62:.74))):undefined})}}>{children}</View>;
 return <View pointerEvents="box-none" style={{position:'absolute',left:10,right:10,bottom:6+Math.max(0,bottomInset),alignItems:'center'}}>{compact?<View style={{width:'100%',maxWidth:wide?Math.min(980,Math.max(560,width*(width>=1200?.62:.74))):undefined,flexDirection:'row',alignItems:'center'}}>{buttons}{slider}</View>:<>{buttons}{slider}</>}</View>;
}
export type ReaderSettingsTab='read'|'gesture'|'info'|'comic';
export function ReaderSettingsSheet({visible,onClose,tab,onTabChange,children,dark=false,bottomInset=0,leftInset=0,rightInset=0,allowComic=true}:{visible:boolean;onClose:()=>void;tab:ReaderSettingsTab;onTabChange:(tab:ReaderSettingsTab)=>void;children:React.ReactNode;dark?:boolean;bottomInset?:number;leftInset?:number;rightInset?:number;allowComic?:boolean}){
 const palette=dark?readerSettingsPalettes.dark:readerSettingsPalettes.light;
 const {sheet,close,onClosed}=useSheetDismiss(onClose,visible);
 const [containerHeight,setContainerHeight]=useState(0),[containerWidth,setContainerWidth]=useState(0),[tabsHeight,setTabsHeight]=useState(0);
 const offsets=useRef<Partial<Record<ReaderSettingsTab,number>>>({});
 useEffect(()=>{if(!visible)offsets.current={};},[visible]);
 const scrollKey=`${tab}:${containerWidth||'unmeasured'}:${leftInset}:${rightInset}`;
 // Each tab owns its offset. A fresh value is supplied only when the native
 // scroll view is recreated, so ordinary setting changes do not jump it back.
 const initialOffset=useMemo(()=>({x:0,y:offsets.current[tab]||0}),[scrollKey,tab,visible]);
 const scrollMaxHeight=containerHeight>0&&tabsHeight>0?Math.max(0,containerHeight*0.7-tabsHeight-28):undefined;
 const tabs:ReadonlyArray<{key:ReaderSettingsTab;label:string}>=[{key:'read',label:'阅读'},{key:'gesture',label:'手势'},{key:'info',label:'信息条'},...(allowComic?[{key:'comic' as const,label:'本漫'}]:[])];
 return <InTreeOverlay fullScreen visible={visible} onRequestClose={close}><ReaderSettingsTheme.Provider value={palette}><View style={{flex:1}} onLayout={event=>{const {width,height}=event.nativeEvent.layout;setContainerHeight(height);if(width>0)setContainerWidth(width);}}><BottomSheet ref={sheet} backdropComponent={props=><SheetBackdrop {...props} label="关闭阅读设置"/>} accessible={false} index={0} snapPoints={['70%']} enableDynamicSizing={false} enableContentPanningGesture={false} enablePanDownToClose onClose={onClosed} backgroundStyle={{backgroundColor:palette.surface,borderRadius:24}} handleIndicatorStyle={{backgroundColor:palette.handle,width:40}}><View style={{flex:1,minHeight:0}}><View accessibilityRole="tablist" onLayout={event=>setTabsHeight(event.nativeEvent.layout.height)} style={{paddingLeft:leftInset+16,paddingRight:rightInset+16,flexDirection:'row'}}>{tabs.map(item=><Pressable key={item.key} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{selected:tab===item.key}} onPress={()=>onTabChange(item.key)} style={{flex:1,alignItems:'center',paddingVertical:12,borderBottomWidth:tab===item.key?3:0,borderBottomColor:palette.accent}}><Text style={{fontSize:14,fontWeight:tab===item.key?'700':'500',color:tab===item.key?palette.accent:palette.secondary}}>{item.label}</Text></Pressable>)}</View><BottomSheetScrollView key={scrollKey} contentOffset={initialOffset} onScroll={event=>{offsets.current[tab]=Math.max(0,event.nativeEvent.contentOffset.y);}} style={{flex:1,minHeight:0,maxHeight:scrollMaxHeight}} showsVerticalScrollIndicator persistentScrollbar keyboardShouldPersistTaps="handled" contentContainerStyle={{width:containerWidth||undefined,paddingLeft:leftInset+16,paddingRight:rightInset+16,paddingTop:8,paddingBottom:Math.max(24,bottomInset+12)}}><View style={{width:containerWidth?Math.max(0,containerWidth-leftInset-rightInset-32):undefined,gap:8}}>{children}</View></BottomSheetScrollView></View></BottomSheet></View></ReaderSettingsTheme.Provider></InTreeOverlay>;
}

/** 面板中统一使用可触达的选项卡，长文案可换行。 */
export function ReaderSettingButton({label,onPress,disabled}:{label:string;onPress:()=>void;disabled?:boolean}){
 const palette=useReaderSettingsPalette();
 return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={{flexBasis:'48%',flexGrow:1,minHeight:48,paddingHorizontal:14,paddingVertical:11,borderRadius:12,backgroundColor:palette.card,justifyContent:'center',opacity:disabled?0.4:1}}><Text style={{fontSize:14,fontWeight:'600',color:palette.text}}>{label}</Text></Pressable>;
}

/** 展示源版可直接点选的阅读/翻页模式，并向辅助技术报告选中项。 */
export function ReaderSettingChoices<T extends string>({title,value,options,onChange}:{title:string;value:T;options:ReadonlyArray<{value:T;label:string}>;onChange:(value:T)=>void}){
 const palette=useReaderSettingsPalette();
 return <View style={{flexBasis:'100%',gap:10,marginBottom:10}}><Text style={{fontSize:14,fontWeight:'700',color:palette.text}}>{title}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{options.map(option=><Pressable key={option.value} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{checked:option.value===value}} onPress={()=>{if(option.value!==value)onChange(option.value);}} style={{minHeight:40,justifyContent:'center',paddingHorizontal:14,paddingVertical:8,borderRadius:20,borderWidth:option.value===value?1.5:1,borderColor:option.value===value?palette.accent:palette.border,backgroundColor:option.value===value?palette.selected:palette.card}}><Text style={{color:option.value===value?palette.accentText:palette.text,fontWeight:option.value===value?'700':'500'}}>{option.label}</Text></Pressable>)}</View></View>;
}

/** 与源端设置卡一致的开关及说明。 */
export function ReaderSettingSwitch({title,subtitle,value,onChange}:{title:string;subtitle:string;value:boolean;onChange:(value:boolean)=>void}){
 const palette=useReaderSettingsPalette();
 return <View style={{flexBasis:'100%',minHeight:64,paddingLeft:12,paddingRight:8,paddingVertical:8,borderRadius:16,borderWidth:1,borderColor:palette.border,backgroundColor:palette.card,flexDirection:'row',alignItems:'center',gap:10}}><View style={{flex:1}}><Text style={{fontSize:14,fontWeight:'600',color:palette.text}}>{title}</Text><Text style={{fontSize:12,color:palette.secondary,marginTop:3}}>{subtitle}</Text></View><Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{false:'#aaa3ae',true:palette.accent}}/></View>;
}
