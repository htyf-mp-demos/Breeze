import React from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import BottomSheet from '@gorhom/bottom-sheet';
import {InTreeOverlay} from '../ui/InTreeOverlay';
import {SheetBackdrop} from '../ui/SheetBackdrop';
import {useSheetDismiss} from '../ui/useSheetDismiss';
import type {SyncSettings} from './syncSettings';

export function syncServiceName(type:SyncSettings['type']){return type==='none'?'不启用':type==='webdav'?'WebDAV':'S3';}
/** 选项和取消均先完成关闭动画，再通知外层更新。 */
export function SyncServiceSheet({visible,value,onSelect,onClose,dark=false}:{dark?:boolean;visible:boolean;value:SyncSettings['type'];onSelect:(type:SyncSettings['type'])=>void;onClose:()=>void}){
 const {sheet,close,onClosed}=useSheetDismiss(onClose,visible);
 const colors=dark?{surface:'#2b2930',text:'#e6e0e9',accent:'#d0bcff',handle:'#938f99'}:{surface:'#fdfbff',text:'#1d1b20',accent:'#6750a4',handle:'#c5beca'};
 return <InTreeOverlay fullScreen visible={visible} onRequestClose={close}><View style={{flex:1}}><BottomSheet ref={sheet} accessible={false} index={0} snapPoints={['42%']} enableDynamicSizing={false} enablePanDownToClose onClose={onClosed} backdropComponent={props=><SheetBackdrop {...props} label="关闭同步服务选择"/>} backgroundStyle={{backgroundColor:colors.surface,borderRadius:24}} handleIndicatorStyle={{backgroundColor:colors.handle,width:40}}><View style={{flex:1,paddingHorizontal:24}}><Text style={{fontSize:20,fontWeight:'600',color:colors.text,marginVertical:12}}>同步服务</Text>{(['none','webdav','s3'] as const).map(type=><Pressable key={type} accessibilityRole="radio" accessibilityLabel={syncServiceName(type)} accessibilityState={{checked:value===type}} onPress={()=>close(()=>onSelect(type))} style={{minHeight:52,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{fontSize:16,color:colors.text}}>{syncServiceName(type)}</Text>{value===type&&<Text style={{color:colors.accent}}>✓</Text>}</Pressable>)}<Pressable accessibilityRole="button" accessibilityLabel="取消" onPress={()=>close()} style={{alignSelf:'flex-end',padding:12}}><Text style={{color:colors.accent}}>取消</Text></Pressable></View></BottomSheet></View></InTreeOverlay>;
}
