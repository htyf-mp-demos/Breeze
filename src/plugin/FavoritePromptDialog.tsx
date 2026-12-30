import {SelectionSheet} from '../ui/SelectionSheet';
import {BottomSheetTextInput} from '@gorhom/bottom-sheet';
import React,{useMemo,useState} from 'react';
import { Text } from '../ui/AppText';
import { Pressable, Switch, View } from 'react-native';
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const text=(v:unknown)=>v==null?'':String(v);
const button={padding:10,margin:3,backgroundColor:'#e8e8e8',borderRadius:6};
type Option={id:string;label:string;selected:boolean};
function options(raw:unknown):Option[]{return (Array.isArray(raw)?raw:[]).map(obj).map(item=>({id:text(item.id??item.value),label:text(item.label??item.name),selected:item.selected===true})).filter(item=>item.id&&item.label);}
export function FavoritePromptDialog({input,onResult}:{input:Record<string,unknown>;onResult:(result:Record<string,unknown>|null)=>void}){
 const type=text(input.type)||'select',multiple=input.selection==='multiple';const choices=useMemo(()=>options(input.options),[input]);
 const [selected,setSelected]=useState<string[]>(()=>choices.filter(item=>item.selected).map(item=>item.id));
 const [created,setCreated]=useState(''),[value,setValue]=useState('');
 const fields=useMemo(()=>(Array.isArray(input.fields)?input.fields:[]).map(obj),[input]);
 const [values,setValues]=useState<Record<string,unknown>>(()=>{const initial:Record<string,unknown>={};for(const field of fields){const key=text(field.key),kind=text(field.type);if(field.defaultValue!=null)initial[key]=field.defaultValue;else if(kind==='switch'||kind==='confirm')initial[key]=false;else if(kind==='multiChoice')initial[key]=[];}return initial;});
 const formValid=fields.every(field=>{if(field.required!==true)return true;const value=values[text(field.key)],kind=text(field.type);return value!=null&&!(typeof value==='string'&&!value.trim())&&!(Array.isArray(value)&&!value.length)&&(!['switch','confirm'].includes(kind)||value===true);});
 const valid=type==='select'?input.required===false||selected.length>0||!!created.trim():type==='text'?input.required===false||!!value.trim():type==='form'?formValid:type==='confirm';
 const submit=()=>{if(!valid)return;const key=text(input.key);if(type==='select')onResult({...(key?{key}:{}),value:multiple?selected:selected[0]??null,...(created.trim()?{created:created.trim()}:{})});else if(type==='text')onResult({...(key?{key}:{}),value});else if(type==='confirm')onResult({...(key?{key}:{}),value:true});else if(type==='form')onResult({values});};
 const toggle=(id:string)=>{setCreated('');setSelected(old=>multiple?(old.includes(id)?old.filter(v=>v!==id):[...old,id]):[id]);};
 const header=<><Text style={{fontSize:20,fontWeight:'600',color:'#222'}}>{text(input.title)||'云端收藏'}</Text>{!!input.description&&<Text style={{color:'#49454f',marginTop:6,marginBottom:8}}>{text(input.description)}</Text>}</>;
 const footer=<View style={{flexDirection:'row',justifyContent:'flex-end'}}><Pressable accessibilityRole="button" accessibilityLabel="取消" style={button} onPress={()=>onResult(null)}><Text>取消</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="确定" accessibilityState={{disabled:!valid}} disabled={!valid} style={[button,{opacity:valid?1:.5}]} onPress={submit}><Text>确定</Text></Pressable></View>;
 return <SelectionSheet visible onClose={()=>onResult(null)} closeLabel="关闭收藏选择" header={header} footer={footer}>
 {type==='select'&&<>{choices.map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label} style={button} onPress={()=>toggle(item.id)}><Text>{selected.includes(item.id)?'✓ ':''}{item.label}</Text></Pressable>)}{input.allowCreate===true&&<BottomSheetTextInput accessibilityLabel={text(obj(input.createField).label)||'新建收藏夹'} placeholder={text(obj(input.createField).placeholder)} value={created} onChangeText={next=>{setCreated(next);if(next)setSelected([]);}} style={{borderWidth:1,borderColor:'#aaa',padding:8}}/>}</>}
 {type==='text'&&<BottomSheetTextInput accessibilityLabel={text(input.title)||'输入'} placeholder={text(input.description)} value={value} onChangeText={setValue} style={{borderWidth:1,borderColor:'#aaa',padding:8}}/>}
 {type==='form'&&fields.map(field=>{const key=text(field.key),kind=text(field.type)||'text',current=values[key];return <View key={key} style={{marginTop:10}}><Text>{text(field.label)||key}</Text>{kind==='switch'||kind==='confirm'?<Switch accessibilityLabel={text(field.label)||key} value={current===true} onValueChange={next=>setValues(old=>({...old,[key]:next}))}/>:kind==='choice'||kind==='multiChoice'?<View style={{flexDirection:'row',flexWrap:'wrap'}}>{options(field.options).map(item=>{const selectedValue=kind==='choice'?text(current)===item.id:Array.isArray(current)&&current.includes(item.id);return <Pressable key={item.id} style={button} accessibilityRole="button" onPress={()=>setValues(old=>{if(kind==='choice')return {...old,[key]:item.id};const list=Array.isArray(old[key])?old[key] as string[]:[];return {...old,[key]:list.includes(item.id)?list.filter(x=>x!==item.id):[...list,item.id]};})}><Text>{selectedValue?'✓ ':''}{item.label}</Text></Pressable>;})}</View>:<BottomSheetTextInput accessibilityLabel={text(field.label)||key} value={text(current)} placeholder={text(field.placeholder)} secureTextEntry={kind==='password'} keyboardType={kind==='number'?'decimal-pad':'default'} onChangeText={next=>setValues(old=>({...old,[key]:next}))} style={{borderWidth:1,borderColor:'#aaa',padding:8}}/>}</View>;})}
 </SelectionSheet>;
}
