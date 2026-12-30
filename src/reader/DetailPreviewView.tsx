import React,{forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Pressable, View, useWindowDimensions } from 'react-native';
import type {ComicPluginRuntime} from '../plugin/unifiedComicPlugin';
import {appendPreviewUnique,fetchDetailPreview,previewCapability,type PreviewItem} from './detailPreview';
/** 图源预览按源端规则分页；详情变化或离开时丢弃旧响应。 */
export type DetailPreviewHandle={loadMore:()=>void};
export const DetailPreview=forwardRef<DetailPreviewHandle,{plugin:ComicPluginRuntime;comicId:string;normal:Record<string,unknown>;requestExtern:Record<string,unknown>;renderItem:(item:PreviewItem,width:number)=>React.ReactNode}>(function DetailPreview({plugin,comicId,normal,requestExtern,renderItem},ref){
 const [state,setState]=useState<{items:PreviewItem[];page:number;end:boolean;extern:Record<string,unknown>;loading:boolean;error:string}>({items:[],page:0,end:false,extern:{},loading:true,error:''});
 const stateRef=useRef(state);stateRef.current=state;const generation=useRef(0),lock=useRef(false);const {width}=useWindowDimensions();const capability=previewCapability(normal);
 useEffect(()=>{const token=++generation.current;lock.current=false;if(!capability.enabled)return()=>{generation.current++;};setState({items:[],page:0,end:false,extern:{},loading:true,error:''});void load(false,token);return()=>{generation.current++;lock.current=false;};
 // 详情对象改变时重新加载，预览回调不影响请求生命周期。
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[plugin,comicId,normal,requestExtern]);
 async function load(more:boolean,token=generation.current){if(lock.current)return;const previous=stateRef.current;if(more&&(previous.end||previous.loading))return;lock.current=true;setState(old=>({...old,loading:true,error:''}));try{const result=await fetchDetailPreview(plugin,comicId,more?previous.page+1:1,more?previous.extern:{...requestExtern,...capability.extern});if(token!==generation.current)return;const items=more?appendPreviewUnique(previous.items,result.items):result.items;const noProgress=!result.items.length||more&&(items.length===previous.items.length||result.page<=previous.page);setState({items,page:result.page,end:result.hasReachedMax||(result.pages>0&&result.page>=result.pages)||noProgress,extern:result.extern,loading:false,error:''});}catch(error){if(token===generation.current)setState(old=>({...old,loading:false,error:error instanceof Error?error.message:String(error)}));}finally{if(token===generation.current)lock.current=false;}}
 useImperativeHandle(ref,()=>({loadMore:()=>{if(capability.enabled&&!stateRef.current.error&&stateRef.current.page>0)void load(true);}}));
 if(!capability.enabled||!state.loading&&!state.error&&!state.items.length&&state.end)return null;
 const columns=Math.max(1,Math.ceil(Math.max(1,width-52)/180)),tileWidth=Math.max(1,(width-52-(columns-1)*10)/columns);
 return <View style={{paddingTop:18,gap:12}}><Text style={{fontSize:20,fontWeight:'800',color:'#25212a'}}>预览</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{state.items.map((item,index)=><React.Fragment key={`${item.id||item.path}-${index}`}>{renderItem(item,tileWidth)}</React.Fragment>)}</View>{state.loading?<ActivityIndicator/>:state.error?<Pressable accessibilityRole="button" accessibilityLabel="重试加载预览" onPress={()=>void load(state.items.length>0)}><Text style={{color:'#6750a4',padding:10}}>加载失败，点击重试</Text></Pressable>:!state.end?<Pressable accessibilityRole="button" accessibilityLabel="加载更多预览" onPress={()=>void load(true)}><Text style={{color:'#6750a4',padding:10}}>加载更多</Text></Pressable>:null}</View>;
});
