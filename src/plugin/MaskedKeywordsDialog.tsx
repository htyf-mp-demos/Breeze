import React,{useState} from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import {BottomSheetTextInput} from '@gorhom/bottom-sheet';
import {SelectionSheet} from '../ui/SelectionSheet';

export function MaskedKeywordsDialog({words,onAdd,onRemove,onClose}:{words:string[];onAdd:(value:string)=>void;onRemove:(value:string)=>void;onClose:()=>void}) {
 const [value,setValue]=useState('');
 const add=()=>{onAdd(value);setValue('');};
 return <SelectionSheet visible animatedClose onClose={onClose} closeLabel="关闭屏蔽词" header={<><Text style={{fontSize:20,fontWeight:'600',color:'#222'}}>屏蔽词</Text><Text style={{color:'#444'}}>搜索结果的标题、副标题及元数据包含屏蔽词时将被隐藏</Text></>} footer={close=><Pressable accessibilityRole="button" accessibilityLabel="完成" onPress={close} style={{padding:12,alignSelf:'flex-end'}}><Text style={{color:'#6750a4'}}>完成</Text></Pressable>}>
  <View style={{flexDirection:'row',alignItems:'center'}}><BottomSheetTextInput accessibilityLabel="屏蔽词输入" value={value} onChangeText={setValue} onSubmitEditing={add} placeholder="输入屏蔽词" style={{borderWidth:1,borderColor:'#ccc',padding:8,flex:1,color:'#222'}}/><Pressable accessibilityRole="button" accessibilityLabel="添加屏蔽词" onPress={add} style={{padding:12}}><Text style={{color:'#6750a4'}}>添加</Text></Pressable></View>
  {words.length?words.map(word=><View key={word} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{color:'#222'}}>{word}</Text><Pressable accessibilityRole="button" accessibilityLabel={`删除屏蔽词 ${word}`} onPress={()=>onRemove(word)} style={{padding:12}}><Text style={{color:'#6750a4'}}>删除</Text></Pressable></View>):<Text style={{padding:12,color:'#666'}}>暂无屏蔽词</Text>}
 </SelectionSheet>;
}
