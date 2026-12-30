import React from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import {SelectionSheet} from '../ui/SelectionSheet';

export type SourceOption={id:string;name:string};
/** 单选图源列表支持滚动、遮罩和下滑关闭。 */
export function SourceSelector({visible,options,selected,onSelect,onClose,loading=false}:{visible:boolean;options:SourceOption[];selected:string;onSelect:(id:string)=>void;onClose:()=>void;loading?:boolean}){
 return <SelectionSheet visible={visible} onClose={onClose} closeLabel="关闭图源选择" header={<><Text style={{fontSize:22,color:'#222',marginBottom:16}}>选择图源</Text>{loading&&<Text style={{color:'#777',marginBottom:12}}>正在读取图源能力…</Text>}</>} footer={<Pressable accessibilityRole="button" accessibilityLabel="取消" onPress={onClose} style={{alignSelf:'flex-end',padding:8}}><Text style={{color:'#6750a4',fontSize:14}}>取消</Text></Pressable>}><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{options.map(option=><Pressable key={option.id} accessibilityRole="radio" accessibilityLabel={option.name} accessibilityState={{checked:option.id===selected}} onPress={()=>onSelect(option.id)} style={{borderRadius:8,borderWidth:1,borderColor:option.id===selected?'#6750a4':'#c9c5d0',backgroundColor:option.id===selected?'#e8def8':'transparent',paddingHorizontal:12,paddingVertical:9}}><Text style={{color:option.id===selected?'#4f378b':'#29262e',fontSize:14}}>{option.name}</Text></Pressable>)}</View>{!loading&&!options.length&&<Text style={{color:'#777'}}>没有可用图源</Text>}</SelectionSheet>;
}
