import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Image, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type {ComicPluginRuntime} from './unifiedComicPlugin';
import type {LoginField} from './login';
import {createSliderChallenge, verifySliderChallenge, type SliderChallenge, type SliderTrackPoint} from './sliderCaptcha';

/** 宿主内覆盖层：只记录用户手势，不生成或模拟验证码轨迹。 */
export function SliderCaptchaView({plugin,field,values,onComplete}:{plugin:ComicPluginRuntime;field:LoginField;values:Record<string,string>;onComplete:(pass:string|null)=>void}) {
  const {width:windowWidth}=useWindowDimensions();
  const width=Math.max(1,Math.min(320,windowWidth-64));
  const [challenge,setChallenge]=useState<SliderChallenge|null>(null);
  const [phase,setPhase]=useState<'loading'|'ready'|'verifying'|'failed'>('loading');
  const [error,setError]=useState('');const [dx,setDx]=useState(0);
  const live=useRef(true),state=useRef({phase,challenge,width,dx});state.current={phase,challenge,width,dx};
  const track=useRef<SliderTrackPoint[]>([]),started=useRef(0),currentDx=useRef(0);
  const load=useCallback(async (priorError='')=>{setPhase('loading');setError('');setDx(0);currentDx.current=0;track.current=[];
    try{const next=await createSliderChallenge(plugin,field.sliderCreateFnPath,values);if(live.current){setChallenge(next);setPhase('ready');setError(priorError);}}
    catch(e){if(live.current){setChallenge(null);setPhase('failed');setError(e instanceof Error?e.message:String(e));}}
  },[plugin,field.sliderCreateFnPath,values]);
  useEffect(()=>{live.current=true;void load();return()=>{live.current=false;};},[load]);
  const responder=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>state.current.phase==='ready',
    onMoveShouldSetPanResponder:()=>state.current.phase==='ready',
    onPanResponderGrant:()=>{started.current=Date.now();currentDx.current=0;track.current=[[0,0,0]];},
    onPanResponderMove:(event,gesture)=>{const {challenge:c,width:w,phase:p}=state.current;if(!c||p!=='ready')return;const scale=w/c.width,max=Math.max(0,w-c.size*scale);const position=Math.max(0,Math.min(max,gesture.dx));currentDx.current=position;setDx(position);track.current.push([Date.now()-started.current,Math.round(position/scale*10)/10,Math.round(event.nativeEvent.pageY)]);if(track.current.length>500)track.current.splice(1,1);},
    onPanResponderRelease:()=>{const {challenge:c,width:w,phase:p}=state.current;if(!c||p!=='ready')return;if(track.current.length<3){setDx(0);return;}const x=Math.round(currentDx.current/(w/c.width)*10)/10;const captured=track.current.map(point=>[...point] as SliderTrackPoint);setPhase('verifying');void verifySliderChallenge(plugin,field.sliderVerifyFnPath,c,x,captured).then(pass=>{if(live.current)onComplete(pass);},e=>{if(live.current)void load(e instanceof Error?e.message:String(e));});},
    onPanResponderTerminate:()=>{setDx(0);track.current=[];},
  }),[plugin,field.sliderVerifyFnPath,onComplete,load]);
  const scale=challenge?width/challenge.width:1;
  return <View style={styles.overlay} accessibilityViewIsModal><View style={styles.card}><Text style={styles.title}>滑块验证</Text>
    <View style={{width,height:challenge?width*challenge.height/challenge.width:180,backgroundColor:'#eee',overflow:'hidden'}}>
      {challenge&&<><Image source={{uri:`data:image/png;base64,${challenge.bg}`}} style={StyleSheet.absoluteFill} resizeMode="stretch"/><Image source={{uri:`data:image/png;base64,${challenge.piece}`}} style={{position:'absolute',left:dx,top:challenge.y*scale,width:challenge.size*scale,height:challenge.size*scale}} resizeMode="stretch"/></>}
      {phase==='loading'&&<ActivityIndicator style={StyleSheet.absoluteFill}/>}</View>
    <View style={[styles.bar,{width}]}><Text style={styles.hint}>{phase==='verifying'?'验证中…':'按住滑块拖动'}</Text><View {...responder.panHandlers} style={[styles.knob,{left:dx}]}><Text style={styles.knobText}>›</Text></View></View>
    {!!error&&<Text style={styles.error}>{error}</Text>}<View style={styles.actions}><Pressable disabled={phase==='verifying'} onPress={()=>onComplete(null)} style={styles.action}><Text>取消</Text></Pressable><Pressable disabled={phase==='loading'||phase==='verifying'} onPress={()=>void load()} style={styles.action}><Text>{field.sliderRefreshText.trim()||'换一题'}</Text></Pressable></View>
  </View></View>;
}
const styles=StyleSheet.create({overlay:{position:'absolute',top:0,right:0,bottom:0,left:0,backgroundColor:'rgba(0,0,0,.55)',alignItems:'center',justifyContent:'center',zIndex:100},card:{backgroundColor:'#fff',borderRadius:12,padding:16,gap:10},title:{fontSize:18,fontWeight:'600',color:'#222'},bar:{height:44,backgroundColor:'#eee',borderRadius:22,justifyContent:'center',alignItems:'center'},hint:{color:'#666'},knob:{position:'absolute',width:52,height:44,borderRadius:22,backgroundColor:'#476c91',alignItems:'center',justifyContent:'center'},knobText:{color:'#fff',fontSize:26},error:{color:'#b3261e'},actions:{flexDirection:'row',justifyContent:'flex-end'},action:{minHeight:44,paddingHorizontal:16,justifyContent:'center'}});
