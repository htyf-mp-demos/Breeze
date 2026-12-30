import React,{useCallback,useEffect,useRef,useState} from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import jssdk from '@htyf-mp/js-sdk';
import {SearchToolbarIcon} from './SearchToolbarIcon';

/** 搜索结果栏只在与宿主胶囊相交时预留右侧空间。 */
export function SearchResultBar({keyword,disabled,onBack,onEdit,onFilter,dark=false}:{dark?:boolean;keyword:string;disabled:boolean;onBack:()=>void;onEdit:()=>void;onFilter:()=>void}){
 const row=useRef<React.ComponentRef<typeof View>>(null),[inset,setInset]=useState(0);
 const measure=useCallback(()=>row.current?.measureInWindow((x,y,width,height)=>{const r=jssdk.getMenuButtonBoundingClientRect(),gap=8;const valid=r&&[r.left,r.right,r.top,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top;const overlap=valid&&y<r.bottom+gap&&y+height>r.top-gap&&x<r.right+gap&&x+width>r.left-gap;setInset(overlap?Math.max(0,x+width-r.left+gap):0);}),[]);
 useEffect(()=>{const timer=setTimeout(measure,100);return()=>clearTimeout(timer);},[measure]);
 return <View ref={row} onLayout={measure} style={{minHeight:56,flexDirection:'row',alignItems:'center',paddingRight:inset,borderBottomWidth:1,borderBottomColor:dark?'#49454f':'#e4e0e8'}}><Pressable accessibilityRole="button" accessibilityLabel="返回" onPress={onBack} style={{paddingHorizontal:14,paddingVertical:10}}><SearchToolbarIcon name="back" color={dark?"#e6e0e9":"#333"}/></Pressable><Pressable accessibilityRole="button" accessibilityLabel="修改搜索关键词" onPress={onEdit} style={{flex:1,borderRadius:24,backgroundColor:dark?'#2b2930':'#f1eff5',paddingHorizontal:16,paddingVertical:11,flexDirection:'row',alignItems:'center',gap:8}}><SearchToolbarIcon name="search" color={dark?"#d0bcff":"#6750a4"}/><Text numberOfLines={1} style={{flex:1,fontSize:16,color:dark?'#e6e0e9':'#333'}}>{keyword||'搜索漫画'}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="筛选" disabled={disabled} onPress={onFilter} style={{paddingHorizontal:14,paddingVertical:10,opacity:disabled?0.4:1}}><SearchToolbarIcon name="tune" color={dark?"#e6e0e9":"#333"}/></Pressable></View>;
}
