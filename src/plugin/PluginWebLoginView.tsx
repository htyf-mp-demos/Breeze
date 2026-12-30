import React,{useCallback,useEffect,useRef,useState} from 'react';
import { Text } from '../ui/AppText';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import {WebView,type WebViewNavigation} from 'react-native-webview';
import NitroCookies from 'react-native-nitro-cookies';
import {loginCookieHeader,matchesLoginHost,matchesLoginRedirect,type WebLoginConfig} from './webLogin';
import type {ComicPluginRuntime} from './unifiedComicPlugin';

/** WebView 中由用户完成登录；仅在匹配的页面读取 Cookie 并交回当前图源。 */
export function PluginWebLoginView({config,plugin,onComplete}:{config:WebLoginConfig;plugin:ComicPluginRuntime;onComplete:(message:string)=>void}){
 const [url,setUrl]=useState(config.openUrl),[status,setStatus]=useState('请在网页中完成登录'),[loading,setLoading]=useState(false);
 const current=useRef(url),active=useRef(true),inFlight=useRef(false),complete=useRef(onComplete);complete.current=onComplete;
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 const submit=useCallback(async(manual:boolean)=>{
  if(inFlight.current||!active.current)return;const page=current.current;
  try{
   const pageUrl=new URL(page),openUrl=new URL(config.openUrl),watch=config.watchUrl?new URL(config.watchUrl):null;
   if(!matchesLoginHost(pageUrl.hostname,openUrl.hostname)&&!(watch&&matchesLoginHost(pageUrl.hostname,watch.hostname)))return;
   if(config.watchUrl&&!matchesLoginRedirect(page,config.watchUrl)){if(manual)setStatus('请先完成登录并进入目标页面');return;}
   if(!config.watchUrl&&!manual)return;
   inFlight.current=true;if(manual)setLoading(true);
   const target=config.watchUrl||page;const cookies=await NitroCookies.getList(target,Platform.OS==='ios');
   if(!active.current||current.current!==page)return;
   const cookie=loginCookieHeader(cookies,target,config.ignoreNames);
   if(!cookie){if(manual&&active.current)setStatus('未读取到可同步的登录信息');return;}
   const result=await plugin.call(config.setCookieFnPath,[{cookie,url:page,extern:{}}]);
   if(active.current)complete.current(String((result as Record<string,unknown>)?.message||'登录信息已同步'));
  }catch(error){if(active.current)setStatus(`同步失败：${error instanceof Error?error.message:String(error)}`);}
  finally{inFlight.current=false;if(active.current)setLoading(false);}
 },[config,plugin]);
 useEffect(()=>{if(!config.watchUrl||!matchesLoginRedirect(url,config.watchUrl))return;void submit(false);const timer=setInterval(()=>void submit(false),config.intervalMs);return()=>clearInterval(timer);},[url,config,submit]);
 const onNavigate=(navigation:WebViewNavigation)=>{current.current=navigation.url;setUrl(navigation.url);};
 return <View style={styles.root}><Text style={styles.status}>{status}</Text><WebView source={{uri:config.openUrl}} sharedCookiesEnabled thirdPartyCookiesEnabled onNavigationStateChange={onNavigate} onError={()=>setStatus('网页加载失败，请检查网络后重试')} onHttpError={event=>{if([403,429,503].includes(event.nativeEvent.statusCode))setStatus(`网页访问失败（${event.nativeEvent.statusCode}）`);}}/><Pressable accessibilityRole="button" disabled={loading} style={styles.button} onPress={()=>void submit(true)}><Text style={styles.buttonText}>{loading?'正在同步…':'同步登录'}</Text></Pressable></View>;
}
const styles=StyleSheet.create({root:{flex:1},status:{padding:8,textAlign:'center'},button:{padding:12,backgroundColor:'#496d92',alignItems:'center'},buttonText:{color:'#fff',fontSize:16}});
