import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Pressable,StatusBar,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {breezeStorage} from '../storage/storage';
import {PluginSettingsView} from './PluginSettingsView';
import {commitPluginSetting,loadPluginSettings,requiresPluginWebLogin,type PluginSettings} from './pluginSettings';
import {parseWebLogin,type WebLoginConfig} from './webLogin';
import {PluginInvocationError} from './bundleDispatcher';
import type {ComicPluginRuntime} from './unifiedComicPlugin';

type OpenedPlugin={plugin:ComicPluginRuntime;dispose:()=>void};
type OpenPlugin=(id:string,signal:AbortSignal)=>Promise<OpenedPlugin>;
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const message=(value:unknown)=>(value instanceof PluginInvocationError&&value.rawMessage.trim()?value.rawMessage:value instanceof Error?value.message:String(value)).trim()||'未知错误';

/** 发现页可为停用图源独立打开设置，不切换当前阅读图源。 */
export function StandalonePluginSettings({id,name,open,onBack,onWebLogin,header,dark=false,focused=true}:{id:string;name:string;open:OpenPlugin;onBack:()=>void;header?:React.ReactNode;onWebLogin:(config:WebLoginConfig,plugin:ComicPluginRuntime,onComplete:(message:string)=>void)=>void;dark?:boolean;focused?:boolean}){
 const [settings,setSettings]=useState<PluginSettings|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[retry,setRetry]=useState(0);
 const alive=useRef(false),running=useRef(false),current=useRef<OpenedPlugin|null>(null),revision=useRef(0);
 const colors=dark?{background:'#141218',text:'#e6e0e9',secondary:'#cac4d0',accent:'#d0bcff'}:{background:'#fafafa',text:'#1d1b20',secondary:'#49454f',accent:'#6750a4'};
 useEffect(()=>{if(focused)StatusBar.setBarStyle(dark?'light-content':'dark-content');},[dark,focused]);
 useEffect(()=>{alive.current=true;const generation=++revision.current,controller=new AbortController();let opened:OpenedPlugin|null=null;
  setBusy(true);setError('');setSettings(null);setNotice('');
  void (async()=>{try{opened=await open(id,controller.signal);if(!alive.current||revision.current!==generation){opened.dispose();opened=null;return;}current.current=opened;const loaded=await loadPluginSettings(opened.plugin);if(alive.current&&revision.current===generation)setSettings(loaded);}catch(e){if(alive.current&&revision.current===generation)setError(message(e));}finally{if(alive.current&&revision.current===generation)setBusy(false);}})();
  return()=>{alive.current=false;revision.current++;controller.abort();if(current.current===opened)current.current=null;opened?.dispose();};
 },[id,open,retry]);
 const refresh=async(plugin:ComicPluginRuntime)=>{const generation=revision.current;try{const loaded=await loadPluginSettings(plugin);if(alive.current&&generation===revision.current)setSettings(loaded);}catch(e){if(alive.current&&generation===revision.current)setError(message(e));}};
 const showWeb=(config:WebLoginConfig,plugin:ComicPluginRuntime)=>{const generation=revision.current;onWebLogin(config,plugin,value=>{if(!alive.current||generation!==revision.current)return;setNotice(value);void refresh(plugin);});};
 const run=(task:(plugin:ComicPluginRuntime,isCurrent:()=>boolean)=>Promise<void>)=>{const opened=current.current;if(!opened||running.current)return;running.current=true;setBusy(true);setError('');const generation=revision.current,isCurrent=()=>alive.current&&generation===revision.current;void task(opened.plugin,isCurrent).catch(e=>{if(isCurrent())setError(message(e));}).finally(()=>{running.current=false;if(isCurrent())setBusy(false);});};
 return <SafeAreaView style={{flex:1,backgroundColor:colors.background}} edges={['top','bottom']}>{header??<View style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:16,gap:16}}><Pressable accessibilityRole="button" accessibilityLabel="返回" onPress={onBack} style={{minHeight:44,justifyContent:'center'}}><Text style={{color:colors.accent,fontSize:16}}>‹ 返回</Text></Pressable><Text numberOfLines={1} style={{flex:1,color:colors.text,fontSize:18,fontWeight:'600'}}>{name} 设置</Text></View>}{!!notice&&<Text style={{padding:12,color:colors.secondary}}>{notice}</Text>}{!!error&&<View style={{padding:16}}><Text accessibilityRole="alert" style={{color:'#b3261e'}}>{error}</Text>{!settings&&<Pressable accessibilityRole="button" accessibilityLabel="重试" onPress={()=>setRetry(value=>value+1)} style={{minHeight:44,justifyContent:'center'}}><Text style={{color:colors.accent}}>重试</Text></Pressable>}</View>}{settings&&<PluginSettingsView settings={settings} busy={busy} dark={dark} onCommit={(field,value)=>run(async (plugin,isCurrent)=>{await commitPluginSetting(plugin,breezeStorage,id,field,value,config=>{if(isCurrent())showWeb(config,plugin);});if(isCurrent()){setSettings(old=>old?{...old,values:{...old.values,[field.key]:value}}:old);setNotice('已保存');}})} onAction={path=>run(async (plugin,isCurrent)=>{const result=object(await plugin.call(path,[{extern:{}}]));if(requiresPluginWebLogin(result)){const config=parseWebLogin(result);if(!config)throw new Error('网页登录配置无效');if(isCurrent())showWeb(config,plugin);return;}if(isCurrent())setNotice(String(result.message??object(result.data).message??'操作成功'));})}/>}{busy&&<ActivityIndicator accessibilityLabel="加载中" color={colors.accent}/>}</SafeAreaView>;
}
