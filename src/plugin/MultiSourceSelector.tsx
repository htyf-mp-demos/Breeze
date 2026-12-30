import React from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import {SelectionSheet} from '../ui/SelectionSheet';
import type {SourceOption} from './SourceSelector';

/** 图源选择先编辑草稿，只有应用时才提交。 */
export function MultiSourceSelector({visible,options,draft,onChange,onClose,onApply,dark=false}:{dark?:boolean;visible:boolean;options:SourceOption[];draft:Record<string,boolean>;onChange:(value:Record<string,boolean>)=>void;onClose:()=>void;onApply:()=>void}){
 const chip=(active:boolean)=>({borderRadius:8,borderWidth:1,borderColor:active?'#cabde2':'#c9c5d0',backgroundColor:active?'#e8def8':'transparent',paddingHorizontal:12,paddingVertical:8});
 const header=<><Text style={{fontSize:22,color:dark?'#e6e0e9':'#222',marginBottom:12}}>选择图源</Text><View style={{flexDirection:'row',gap:16,marginBottom:12}}><Pressable accessibilityRole="button" accessibilityLabel="全选" onPress={()=>onChange(Object.fromEntries(options.map(source=>[source.id,true])))}><Text style={{color:dark?'#d0bcff':'#6750a4'}}>全选</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="全不选" onPress={()=>onChange(Object.fromEntries(options.map(source=>[source.id,false])))}><Text style={{color:dark?'#d0bcff':'#6750a4'}}>全不选</Text></Pressable></View></>;
 const footer=<View style={{flexDirection:'row',justifyContent:'flex-end',gap:16}}><Pressable accessibilityRole="button" accessibilityLabel="取消" onPress={onClose} style={{padding:8}}><Text style={{color:dark?'#d0bcff':'#6750a4'}}>取消</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="应用" onPress={onApply} style={{paddingHorizontal:18,paddingVertical:8,borderRadius:20,backgroundColor:'#6750a4'}}><Text style={{color:'#fff'}}>应用</Text></Pressable></View>;
 return <SelectionSheet dark={dark} visible={visible} onClose={onClose} closeLabel="关闭多图源选择" header={header} footer={footer}><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{options.map(source=><Pressable key={source.id} accessibilityRole="checkbox" accessibilityLabel={source.name} accessibilityState={{checked:!!draft[source.id]}} style={chip(!!draft[source.id])} onPress={()=>onChange({...draft,[source.id]:!draft[source.id]})}><Text style={{color:draft[source.id]?'#332c3c':dark?'#e6e0e9':'#332c3c'}}>{source.name}</Text></Pressable>)}</View></SelectionSheet>;
}
