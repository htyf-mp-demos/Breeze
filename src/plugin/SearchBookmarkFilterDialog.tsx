import {SelectionSheet} from '../ui/SelectionSheet';
import React,{useState} from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import {bookmarkProbeOptions} from './searchBookmarkFilter';
import type {SourceOption} from './SourceSelector';

export type BookmarkFilter={sources:string[];ascending:boolean;probePages:number};
/** 筛选草稿仅在用户应用后生效，取消不改变现有列表和设置。 */
export function SearchBookmarkFilterDialog({sources,initial,onCancel,onApply}:{sources:SourceOption[];initial:BookmarkFilter;onCancel:()=>void;onApply:(value:BookmarkFilter)=>void}){
 const [draft,setDraft]=useState<BookmarkFilter>(()=>({...initial,sources:[...initial.sources]}));
 const sorted=[...sources].sort((a,b)=>a.name.localeCompare(b.name));
 const allSelected=sources.every(item=>draft.sources.includes(item.id))&&draft.sources.length===sources.length;
 const chip=(active:boolean)=>({borderRadius:8,borderWidth:1,borderColor:active?'#cabde2':'#c9c5d0',backgroundColor:active?'#e8def8':'transparent',paddingHorizontal:12,paddingVertical:8});
 const choice=(label:string,active:boolean,press:()=>void,accessibilityLabel=label)=><Pressable key={accessibilityLabel} accessibilityRole="checkbox" accessibilityLabel={accessibilityLabel} accessibilityState={{checked:active}} onPress={press} style={chip(active)}><Text style={{color:'#332c3c'}}>{label}</Text></Pressable>;
 return <SelectionSheet visible onClose={onCancel} closeLabel="关闭书签筛选" header={<Text style={{fontSize:22,color:'#222',marginBottom:12}}>筛选</Text>} footer={<View style={{flexDirection:'row',justifyContent:'flex-end',gap:16}}><Pressable accessibilityRole="button" accessibilityLabel="取消" onPress={onCancel} style={{padding:8}}><Text style={{color:'#6750a4'}}>取消</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="应用" onPress={()=>onApply(draft)} style={{paddingHorizontal:18,paddingVertical:8,borderRadius:20,backgroundColor:'#6750a4'}}><Text style={{color:'#fff'}}>应用</Text></Pressable></View>}><Text style={{color:'#444',marginBottom:8}}>排序</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{choice('最新在前',!draft.ascending,()=>setDraft({...draft,ascending:false}))}{choice('最早在前',draft.ascending,()=>setDraft({...draft,ascending:true}))}</View><View style={{flexDirection:'row',alignItems:'center',gap:16,marginTop:16,marginBottom:8}}><Text style={{color:'#444'}}>图源</Text><Pressable accessibilityRole="button" accessibilityLabel={allSelected?'取消全选':'全选'} onPress={()=>setDraft({...draft,sources:allSelected?[]:sources.map(item=>item.id)})}><Text style={{color:'#6750a4'}}>{allSelected?'取消全选':'全选'}</Text></Pressable></View><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{sorted.map(source=>choice(source.name,draft.sources.includes(source.id),()=>setDraft({...draft,sources:draft.sources.includes(source.id)?draft.sources.filter(id=>id!==source.id):[...draft.sources,source.id]}),`图源 ${source.name}`))}</View><Text style={{color:'#444',marginTop:16,marginBottom:8}}>向后找回页数</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{bookmarkProbeOptions.map(value=>choice(String(value),draft.probePages===value,()=>setDraft({...draft,probePages:value}),`找回 ${value} 页`))}</View></SelectionSheet>;
}
