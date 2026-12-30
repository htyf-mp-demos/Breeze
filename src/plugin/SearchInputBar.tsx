import React,{useCallback,useEffect,useRef,useState} from 'react';
import { Text, TextInput } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import jssdk from '@htyf-mp/js-sdk';
import {SearchToolbarIcon} from './SearchToolbarIcon';
import {subscribeLayoutTransition} from '../navigation/layoutTransition';

/** 搜索输入展开时覆盖下方内容，避免长关键词挤动搜索历史。 */
export function SearchInputBar({keyword,disabled,autoFocus=false,filterLabel="选择搜索图源",onChange,onSubmit,onBack,onFilter,dark=false}:{dark?:boolean;keyword:string;disabled:boolean;autoFocus?:boolean;filterLabel?:string;onChange:(value:string)=>void;onSubmit:()=>void;onBack:()=>void;onFilter:()=>void}){
 const row=useRef<React.ComponentRef<typeof View>>(null),input=useRef<React.ComponentRef<typeof TextInput>>(null),mounted=useRef(true),[inset,setInset]=useState(0),[focused,setFocused]=useState(autoFocus),[contentHeight,setContentHeight]=useState(44),[inputWidth,setInputWidth]=useState(0);
 const measure=useCallback(()=>row.current?.measureInWindow((x,y,width,height)=>{if(!mounted.current)return;const r=jssdk.getMenuButtonBoundingClientRect(),gap=8;const valid=r&&[r.left,r.right,r.top,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top;const overlap=valid&&y<r.bottom+gap&&y+height>r.top-gap&&x<r.right+gap&&x+width>r.left-gap;setInset(overlap?Math.max(0,x+width-r.left+gap):0);}),[]);
 useEffect(()=>{mounted.current=true;const timers=[100,500,1500,3000].map(delay=>setTimeout(measure,delay));let transitionTimer:ReturnType<typeof setTimeout>|null=null;const unsubscribe=subscribeLayoutTransition(()=>{if(transitionTimer!==null)clearTimeout(transitionTimer);transitionTimer=setTimeout(measure,0);});return()=>{mounted.current=false;timers.forEach(clearTimeout);if(transitionTimer!==null)clearTimeout(transitionTimer);unsubscribe();};},[measure]);
 return <View ref={row} onLayout={measure} style={{minHeight:64,flexDirection:'row',alignItems:'center',paddingRight:inset,borderBottomWidth:1,borderBottomColor:dark?'#49454f':'#e4e0e8',zIndex:5}}>
  <Pressable accessibilityRole="button" accessibilityLabel="返回" onPress={onBack} style={{paddingHorizontal:14,paddingVertical:10}}><SearchToolbarIcon name="back" color={dark?"#e6e0e9":"#333"}/></Pressable>
  <View style={{flex:1,height:48,position:'relative',zIndex:1}}>
   <View style={{position:'absolute',top:0,left:0,right:0,minHeight:48,flexDirection:'row',alignItems:'center',borderRadius:24,backgroundColor:dark?'#2b2930':'#f1eff5',paddingHorizontal:12,elevation:focused?3:0}}>
    <SearchToolbarIcon name="search" color={dark?"#d0bcff":"#6750a4"}/>
    <TextInput ref={input} autoFocus={autoFocus} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} accessibilityLabel="搜索漫画" value={keyword} onChangeText={value=>onChange(value.replace(/[\r\n]/g,''))} onLayout={event=>setInputWidth(event.nativeEvent.layout.width)} onSubmitEditing={()=>{if(!disabled)onSubmit();}} placeholder="搜索漫画" placeholderTextColor={dark?"#cac4d0":"#777"} keyboardType="default" multiline submitBehavior="blurAndSubmit" returnKeyType="search" style={{flex:1,height:focused?contentHeight:44,marginLeft:8,color:dark?'#e6e0e9':'#222',fontSize:16,textAlignVertical:'center',paddingVertical:8}}/>
    {inputWidth>0&&<Text pointerEvents="none" onTextLayout={event=>setContentHeight(Math.max(44,Math.min(148,event.nativeEvent.lines.length*22+16)))} style={{position:'absolute',left:40,top:0,width:inputWidth,fontSize:16,lineHeight:22,opacity:0}}>{keyword||' '}</Text>}
    {focused&&<Pressable accessibilityRole="button" accessibilityLabel={keyword?'清空搜索关键词':'关闭搜索输入'} onPress={()=>keyword?onChange(''):input.current?.blur()} style={{padding:8}}><SearchToolbarIcon name="close" color={dark?"#cac4d0":"#666"}/></Pressable>}
    <Pressable accessibilityRole="button" accessibilityLabel="提交搜索" disabled={disabled} onPress={onSubmit} style={{padding:8}}><Text style={{color:dark?'#d0bcff':'#6750a4'}}>搜索</Text></Pressable>
   </View>
  </View>
  <Pressable accessibilityRole="button" accessibilityLabel={filterLabel} disabled={disabled} onPress={onFilter} style={{paddingHorizontal:14,paddingVertical:10,opacity:disabled?0.4:1}}><SearchToolbarIcon name="tune" color={dark?"#e6e0e9":"#333"}/></Pressable>
 </View>;
}
