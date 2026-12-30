import React,{useEffect,useRef,useState} from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import {searchAggregateSource,type AggregateItems,type AggregateRuntime,type AggregateSource} from './aggregateSearch';
import {homeErrorMessage} from './homeScenes';
import {filterMaskedComics} from './maskedKeywords';
import {MultiSourceSelector} from './MultiSourceSelector';

type Result={status:'loading'|'done'|'error';items:AggregateItems;error:string};
/** 每个来源独立展示结果；旧批次的迟到结果不会覆盖新的选择。 */
export function AggregateSearchView({sources,keyword,extern,maskedKeywords,initialSelected,onSelection,open,onSource,onEditSearch,renderItems,dark=false}:{dark?:boolean;sources:AggregateSource[];keyword:string;extern:Record<string,unknown>;maskedKeywords:string[];initialSelected:Record<string,boolean>|null;onSelection:(value:Record<string,boolean>)=>void;open:(source:AggregateSource,signal?:AbortSignal)=>Promise<AggregateRuntime>;onSource:(source:AggregateSource)=>void;onEditSearch:()=>void;renderItems:(source:AggregateSource,items:AggregateItems)=>React.ReactElement}){
 const [selected,setSelected]=useState<Record<string,boolean>>(()=>initialSelected??Object.fromEntries(sources.map(source=>[source.id,true])));
 const [results,setResults]=useState<Record<string,Result>>({}),[started,setStarted]=useState(false);
 const [onlyResults,setOnlyResults]=useState(true),[showErrors,setShowErrors]=useState(true);
 const [selectorOpen,setSelectorOpen]=useState(false),[draft,setDraft]=useState<Record<string,boolean>>({});
 const version=useRef(0),attempts=useRef<Record<string,number>>({}),controllers=useRef(new Map<string,AbortController>());
 const cancelAll=()=>{for(const controller of controllers.current.values())controller.abort();controllers.current.clear();};
 const runOne=(source:AggregateSource,generation:number)=>{controllers.current.get(source.id)?.abort();const controller=new AbortController();controllers.current.set(source.id,controller);const attempt=(attempts.current[source.id]??0)+1;attempts.current[source.id]=attempt;setResults(old=>({...old,[source.id]:{status:'loading',items:[],error:''}}));
  void searchAggregateSource(source,keyword,extern,open,controller.signal).then(items=>{if(!controller.signal.aborted&&version.current===generation&&attempts.current[source.id]===attempt)setResults(old=>({...old,[source.id]:{status:'done',items,error:''}}));},error=>{if(!controller.signal.aborted&&version.current===generation&&attempts.current[source.id]===attempt)setResults(old=>({...old,[source.id]:{status:'error',items:[],error:homeErrorMessage(error)}}));}).finally(()=>{if(controllers.current.get(source.id)===controller)controllers.current.delete(source.id);});};
 const search=(selection:Record<string,boolean>)=>{const generation=++version.current;cancelAll();setStarted(true);setResults({});for(const source of sources)if(selection[source.id])runOne(source,generation);};
 useEffect(()=>{search(selected);return()=>{version.current++;cancelAll();};
  // 创建结果页时按所选来源搜索；后续更改由 changeSelection 处理。
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 const changeSelection=(next:Record<string,boolean>)=>{setSelected(next);onSelection(next);if(started)search(next);};
 const activeSources=sources.filter(source=>selected[source.id]);
 const pending=activeSources.some(source=>results[source.id]?.status==='loading');
 const hasResponse=activeSources.some(source=>results[source.id]&&results[source.id].status!=='loading');
 const chip=(active:boolean)=>({borderRadius:8,borderWidth:1,borderColor:active?'#cabde2':'#c9c5d0',backgroundColor:active?'#e8def8':'transparent',paddingHorizontal:12,paddingVertical:8});
 return <View style={{flex:1}}>
  <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingTop:8,gap:8}}><Pressable accessibilityRole="button" accessibilityLabel="修改搜索关键词" onPress={onEditSearch} style={{flex:1,backgroundColor:dark?'#2b2930':'#f1eff5',borderRadius:24,paddingHorizontal:16,paddingVertical:11}}><Text numberOfLines={1} style={{fontSize:16,color:dark?'#e6e0e9':'#333'}}>⌕  {keyword||'搜索漫画'}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="选择搜索图源" onPress={()=>{setDraft({...selected});setSelectorOpen(true);}} style={{padding:10}}><Text style={{fontSize:20,color:dark?'#d0bcff':'#6750a4'}}>☷</Text></Pressable></View>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,paddingHorizontal:12,paddingVertical:10}}><Pressable accessibilityRole="checkbox" accessibilityState={{checked:onlyResults}} style={chip(onlyResults)} onPress={()=>setOnlyResults(!onlyResults)}><Text style={{color:onlyResults?'#332c3c':dark?'#e6e0e9':'#332c3c'}}>仅显示有结果</Text></Pressable><Pressable accessibilityRole="checkbox" accessibilityState={{checked:showErrors}} style={chip(showErrors)} onPress={()=>setShowErrors(!showErrors)}><Text style={{color:showErrors?'#332c3c':dark?'#e6e0e9':'#332c3c'}}>显示错误</Text></Pressable></View>
  <MultiSourceSelector dark={dark} visible={selectorOpen} options={sources} draft={draft} onChange={setDraft} onClose={()=>setSelectorOpen(false)} onApply={()=>{setSelectorOpen(false);changeSelection(draft);}}/>
  {pending&&!hasResponse?<View style={{flex:1,justifyContent:'center'}}><ActivityIndicator/></View>:<View style={{flex:1}}>{pending&&<View style={{height:2,backgroundColor:'#cabde2'}}/>}<ScrollView>{started&&activeSources.map(source=>{const result=results[source.id];if(!result)return null;const visible=filterMaskedComics(result.items,maskedKeywords),showSection=visible.length>0||!onlyResults;return <View key={source.id} style={{paddingBottom:10}}>{showSection&&<><Pressable accessibilityRole="button" onPress={()=>onSource(source)} style={{margin:5,paddingHorizontal:10,paddingVertical:8,borderRadius:8,backgroundColor:dark?'#2b2930':'#f6f4f9',flexDirection:'row',alignItems:'center'}}><Text style={{flex:1,fontSize:16,fontWeight:'700',color:dark?'#e6e0e9':'#222'}}>{source.name}</Text><Text style={{fontSize:12,color:dark?'#cac4d0':'#777',marginRight:8}}>{visible.length} 个结果</Text><Text style={{fontSize:18,color:'#888'}}>›</Text></Pressable>{visible.length>0?<View style={{paddingLeft:10}}>{renderItems(source,visible)}</View>:<Text style={{paddingHorizontal:14,paddingVertical:6,color:dark?'#cac4d0':'#777'}}>没有搜索结果</Text>}</>}{result.status==='error'&&showErrors&&<View style={{marginHorizontal:12,padding:12,borderRadius:12,backgroundColor:dark?'#2b2930':'#f4f1f6',flexDirection:'row',alignItems:'center'}}><View style={{flex:1}}><Text style={{fontSize:15,color:dark?'#e6e0e9':'#333'}}>{source.name} 加载失败</Text><Text numberOfLines={2} style={{fontSize:13,color:dark?'#cac4d0':'#777',marginTop:4}}>{result.error}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={`重试 ${source.name}`} onPress={()=>runOne(source,version.current)} style={{padding:10}}><Text style={{fontSize:20,color:dark?'#d0bcff':'#6750a4'}}>↻</Text></Pressable></View>}</View>;})}</ScrollView></View>}
 </View>;
}
