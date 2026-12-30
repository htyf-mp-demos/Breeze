import React from 'react';
import { Text } from '../ui/AppText';
import { Pressable, Switch, View } from 'react-native';
import {SelectionSheet} from '../ui/SelectionSheet';
import type {ShelfSortMode} from './shelfSortSettings';

const options:readonly [ShelfSortMode,string,string][]=[['favorite','收藏记忆排序','开启后，收藏页会记住你最后一次选择的排序'],['history','历史记忆排序','开启后，历史页会记住你最后一次选择的排序'],['download','下载记忆排序','开启后，下载页会记住你最后一次选择的排序']];
export function ShelfSortSettingsDialog({values,onChange,onClose}:{values:Record<ShelfSortMode,boolean>;onChange:(mode:ShelfSortMode,value:boolean)=>void;onClose:()=>void}) {
 return <SelectionSheet visible onClose={onClose} closeLabel="关闭书架设置遮罩" header={<Text style={{fontSize:22,color:'#222',marginBottom:12}}>书架设置</Text>} footer={<Pressable accessibilityRole="button" accessibilityLabel="关闭书架设置" onPress={onClose} style={{alignSelf:'flex-end',padding:10}}><Text style={{color:'#6750a4'}}>关闭</Text></Pressable>}>
  {options.map(([mode,title,subtitle])=><View key={mode} style={{flexDirection:'row',alignItems:'center',paddingVertical:12}}><View style={{flex:1}}><Text style={{fontSize:16,color:'#222'}}>{title}</Text><Text style={{color:'#666',marginTop:4}}>{subtitle}</Text></View><Switch accessibilityLabel={title} value={values[mode]} onValueChange={value=>onChange(mode,value)}/></View>)}
 </SelectionSheet>;
}
