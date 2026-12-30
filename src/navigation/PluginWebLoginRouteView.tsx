import React,{useEffect} from 'react';
import { Text } from '../ui/AppText';
import { View } from 'react-native';
import {PluginWebLoginView} from '../plugin/PluginWebLoginView';
import {completeWebLoginSession,disposeWebLoginSession,getWebLoginSession} from './webLoginSession';

/** 导航页负责关闭会话；系统返回和标题栏返回都会触发卸载清理。 */
export function PluginWebLoginRouteView({sessionId}:{sessionId:number}) {
 const session=getWebLoginSession(sessionId);
 useEffect(()=>()=>disposeWebLoginSession(sessionId),[sessionId]);
 return session
  ? <PluginWebLoginView config={session.config} plugin={session.plugin} onComplete={value=>completeWebLoginSession(sessionId,value)}/>
  : <View><Text>登录会话已失效，请返回后重试</Text></View>;
}
