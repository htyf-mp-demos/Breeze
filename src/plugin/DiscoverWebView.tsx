import React,{useRef,useState} from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import {WebView} from 'react-native-webview';

/** 首页网页使用共享 Cookie 的应用内 WebView；失败时允许重试或打开浏览器。 */
export function DiscoverWebView({url}:{url:string}){
 const currentUrl=useRef(url),[revision,setRevision]=useState(0),[error,setError]=useState(''),[progress,setProgress]=useState(0),[externalError,setExternalError]=useState('');
 const external=(target:string)=>{void Linking.openURL(target).catch(()=>setExternalError('无法打开链接'));};
 return <View style={{flex:1}}>
  <Pressable accessibilityRole="button" onPress={()=>external(url)} style={{padding:10,alignSelf:'flex-end'}}><Text>在浏览器中打开</Text></Pressable>
  {!!externalError&&<Text accessibilityRole="alert">{externalError}</Text>}
  <WebView key={revision} source={{uri:url}} sharedCookiesEnabled thirdPartyCookiesEnabled javaScriptEnabled domStorageEnabled onLoadStart={event=>{currentUrl.current=event.nativeEvent.url;setError('');setProgress(0);}} onLoadProgress={event=>setProgress(event.nativeEvent.progress)} onError={event=>setError(event.nativeEvent.description||'网页加载失败')} onHttpError={event=>{if(event.nativeEvent.url===currentUrl.current)setError(`网页加载失败（${event.nativeEvent.statusCode}）`);}} onShouldStartLoadWithRequest={request=>{const scheme=request.url.split(':',1)[0].toLowerCase();if(['about','data','file','http','https','javascript'].includes(scheme))return true;external(request.url);return false;}} style={error?{height:0,flex:0}:undefined}/>
  {!!error&&<View style={{flex:1,alignItems:'center',justifyContent:'center',padding:24}}><Text accessibilityRole="alert">{error}</Text><Pressable accessibilityRole="button" onPress={()=>{setError('');setProgress(0);setRevision(value=>value+1);}} style={{padding:14}}><Text>重试</Text></Pressable></View>}
  {!error&&progress<1&&<View style={{position:'absolute',top:45,left:0,right:0}}><ActivityIndicator/></View>}
 </View>;
}
