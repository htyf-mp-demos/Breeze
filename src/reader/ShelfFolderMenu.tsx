import {SelectionSheet} from '../ui/SelectionSheet';
import {BottomSheetTextInput} from '@gorhom/bottom-sheet';
import React,{useState} from 'react';
import {Pressable,Text,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';

/** 书架根操作：展开菜单后选择多选或创建文件夹。 */
export function ShelfFolderMenu({onMulti,onCreate,onError,onImport,dark=false}:{dark?:boolean;onMulti:()=>void;onCreate:(name:string)=>void;onError:(message:string)=>void;onImport?:()=>void}){
 const [open,setOpen]=useState(false),[creating,setCreating]=useState(false),[name,setName]=useState('');
 const close=()=>{setCreating(false);setName('');};
 const create=()=>{const value=name.trim();if(!value)return;try{onCreate(value);close();}catch(error){onError(error instanceof Error?error.message:String(error));}};
 const action=(label:string,press:()=>void)=><Pressable accessibilityRole="button" accessibilityLabel={label} onPress={press} style={{alignSelf:'flex-end',paddingHorizontal:16,paddingVertical:12,backgroundColor:'#e8def8',borderRadius:12}}><Text style={{color:'#332c3c',fontSize:14}}>{label}</Text></Pressable>;
 return <><View style={{position:'absolute',right:16,bottom:24,alignItems:'flex-end',gap:8}}>{open&&<>{action('多选',()=>{setOpen(false);onMulti();})}{action('新建文件夹',()=>{setOpen(false);setCreating(true);})}{onImport&&action('导入漫画',()=>{setOpen(false);onImport();})}</>}<Pressable accessibilityRole="button" accessibilityLabel={open?'关闭书架菜单':'打开书架菜单'} onPress={()=>setOpen(!open)} style={{width:56,height:56,alignItems:'center',justifyContent:'center',borderRadius:16,backgroundColor:'#e8def8'}}><Svg width={24} height={24} viewBox="0 0 24 24"><Path fill="#4f378b" d={open?'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z':'M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z'}/></Svg></Pressable></View><SelectionSheet dark={dark} visible={creating} onClose={close} closeLabel="关闭新建文件夹" header={<Text style={{fontSize:22,color:dark?'#e6e0e9':'#222',marginBottom:16}}>创建文件夹</Text>} footer={<View style={{flexDirection:'row',justifyContent:'flex-end',gap:12}}><Pressable accessibilityRole="button" accessibilityLabel="取消新建" onPress={close} style={{padding:10}}><Text style={{color:dark?'#d0bcff':'#6750a4'}}>取消</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="确认新建" onPress={create} style={{padding:10}}><Text style={{color:dark?'#d0bcff':'#6750a4'}}>确定</Text></Pressable></View>}><BottomSheetTextInput accessibilityLabel="文件夹名称" autoFocus value={name} onChangeText={setName} onSubmitEditing={create} placeholder="文件夹名称" placeholderTextColor={dark?"#cac4d0":"#777"} style={{borderBottomWidth:1,borderBottomColor:'#79747e',minHeight:48,color:dark?'#e6e0e9':'#222',fontSize:16}}/></SelectionSheet></>;
}
