import React,{useEffect,useRef,useState} from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Pressable, ScrollView, Switch, View, StatusBar } from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {breezeStorage} from '../storage/storage';
import {useConfirmDialog} from '../ui/InTreeOverlay';
import {htyfReaderSync} from './htyfReaderSync';
import {readSyncSettings,saveSyncSettings,syncDestination,isSyncConfigured,type SyncSettings} from './syncSettings';
import {requestAutoSync} from './readerSyncEvents';
import {SyncServiceSheet,syncServiceName} from './SyncServiceSheet';

const button={minHeight:44,paddingHorizontal:14,paddingVertical:10,borderRadius:12,backgroundColor:'#e9e1f4',justifyContent:'center' as const};
export function SyncSettingsScreen({onBack,onOpenConfig,dark=false,focused=true}:{onBack:()=>void;onOpenConfig:()=>void;dark?:boolean;focused?:boolean}){
 const colors=dark?{background:'#141218',text:'#e6e0e9',secondary:'#cac4d0',accent:'#d0bcff',card:'#36343b',border:'#938f99',buttonText:'#e8def8'}:{background:'#faf8fc',text:'#1d1b20',secondary:'#49454f',accent:'#6750a4',card:'#efebf2',border:'#ccc4d2',buttonText:'#49316f'};
 useEffect(()=>{if(focused)StatusBar.setBarStyle(dark?'light-content':'dark-content');},[dark,focused]);
 useEffect(()=>{if(focused)setSettings(readSyncSettings(breezeStorage));},[focused]);
 const [settings,setSettings]=useState(()=>readSyncSettings(breezeStorage)),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[selectingService,setSelectingService]=useState(false);
 const running=useRef(false),confirm=useConfirmDialog();
 const update=(next:SyncSettings)=>{setSettings(next);saveSyncSettings(breezeStorage,next);setMessage('');};
 const execute=(action:'upload'|'download'|'sync')=>{if(running.current)return;running.current=true;setBusy(true);setMessage('');void (async()=>{
  try{const destination=syncDestination(settings);
   if(action==='upload'){await htyfReaderSync.upload(destination);setMessage('上传完成');}
   else if(action==='download'){const found=await htyfReaderSync.download(destination);setMessage(found?'下载并合并完成':'云端暂无阅读数据');}
   else{await htyfReaderSync.sync(destination);setMessage('同步完成');}
  }catch(error){setMessage(error instanceof Error?error.message:String(error));}finally{running.current=false;setBusy(false);}
 })();};
 const upload=()=>confirm({title:'上传阅读数据',description:'将使用本机漫画记录覆盖云端阅读数据。确定继续吗？',confirmText:'上传',cancelText:'取消',onConfirm:()=>execute('upload')});
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['top','bottom']}><View style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:16,gap:16}}><Pressable accessibilityRole="button" accessibilityLabel="返回" onPress={onBack}><Text style={{color:colors.accent,fontSize:16}}>‹ 返回</Text></Pressable><Text style={{fontSize:20,fontWeight:'600',color:colors.text}}>同步</Text></View>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:14,paddingBottom:40}}><Text style={{fontSize:13,fontWeight:'600',color:colors.accent,paddingTop:8}}>同步</Text><View style={{minHeight:64,flexDirection:'row',alignItems:'center',gap:12}}><View style={{flex:1}}><Text style={{fontSize:16,color:colors.text}}>同步服务</Text><Text style={{fontSize:13,color:colors.secondary,marginTop:4}}>选择服务，统一管理同步策略</Text></View><Pressable accessibilityRole="button" accessibilityLabel="选择同步服务" accessibilityValue={{text:syncServiceName(settings.type)}} disabled={busy} onPress={()=>setSelectingService(true)} style={[button,{backgroundColor:colors.card}]}><Text style={{color:colors.text}}>{syncServiceName(settings.type)} ▾</Text></Pressable></View>
 <Pressable accessibilityRole="button" accessibilityLabel="同步配置" onPress={onOpenConfig} disabled={busy} style={{minHeight:64,flexDirection:'row',alignItems:'center',gap:12}}><View style={{flex:1}}><Text style={{fontSize:16,color:colors.text}}>{settings.type==='none'?'同步配置':`${syncServiceName(settings.type)} 同步配置`}</Text><Text style={{fontSize:13,color:colors.secondary,marginTop:4}}>进入页面，配置地址与鉴权信息</Text></View><Text style={{fontSize:24,color:colors.secondary}}>›</Text></Pressable>
 {isSyncConfigured(settings)&&<><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:colors.text}}>自动同步（每 5 分钟）</Text><Switch trackColor={{false:colors.border,true:colors.accent}} accessibilityLabel="自动同步" value={settings.autoSync} disabled={busy} onValueChange={value=>{update({...settings,autoSync:value});if(value)requestAutoSync();}}/></View><Text style={{color:colors.secondary}}>密码和密钥保存在本设备的应用数据中，当前未使用系统安全存储。</Text><View style={{gap:8}}>{([['同步',()=>execute('sync')],['上传到云端',upload],['从云端下载',()=>execute('download')]] as const).map(([label,onPress])=><Pressable key={label} accessibilityRole="button" accessibilityLabel={label} disabled={busy} onPress={onPress} style={[button,{backgroundColor:colors.card,opacity:busy?.5:1}]}><Text style={{color:colors.buttonText,fontWeight:'600'}}>{label}</Text></Pressable>)}</View></>}
 {busy&&<ActivityIndicator/>}{!!message&&<Text accessibilityRole="alert" style={{color:colors.secondary}}>{message}</Text>}</ScrollView><SyncServiceSheet dark={dark} visible={selectingService} value={settings.type} onClose={()=>setSelectingService(false)} onSelect={type=>{update({...settings,type});setSelectingService(false);}}/></SafeAreaView>;
}
