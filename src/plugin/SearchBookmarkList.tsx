import React from 'react';
import { Text } from '../ui/AppText';
import { FlatList, Pressable, View } from 'react-native';
import Svg, {Path} from 'react-native-svg';
import type {SearchBookmark} from './searchBookmarkStore';

function localTime(value: number): string {
 const date = new Date(value);
 const pad = (part: number) => String(part).padStart(2, '0');
 return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** 搜索书签使用源版的封面、图源、关键词、锚点和创建时间布局。 */
export function SearchBookmarkList({items, filtered, sourceName, cover, onOpen, onRemove}: {
 items: SearchBookmark[]; filtered: boolean; sourceName: (source: string) => string;
 cover: (item: SearchBookmark) => React.ReactNode; onOpen: (item: SearchBookmark) => void; onRemove: (item: SearchBookmark) => void;
}) {
 return <FlatList data={items} keyExtractor={item=>item.uniqueKey} contentContainerStyle={{paddingHorizontal:16,paddingTop:8,paddingBottom:88,flexGrow:1}} ItemSeparatorComponent={()=> <View style={{height:10}}/>} ListEmptyComponent={<View style={{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:32}}><View style={{width:96,height:96,borderRadius:48,backgroundColor:'#e8def8',alignItems:'center',justifyContent:'center'}}><Svg width={44} height={44} viewBox="0 0 24 24"><Path d={filtered?'M3 4h18l-7 8v6l-4 2v-8L3 4M3 3l18 18':'M6 3h12v18l-6-4-6 4V3z'} fill="none" stroke="#4a4458" strokeWidth={1.7}/></Svg></View><Text style={{fontSize:16,fontWeight:'700',marginTop:20,color:'#1d1b20'}}>{filtered?'筛选条件下暂无书签':'暂无搜索书签'}</Text><Text style={{fontSize:14,color:'#49454f',marginTop:8,textAlign:'center'}}>{filtered?'换个筛选条件试试，或去搜索结果页添加':'去搜索结果页点右下角按钮添加一个吧'}</Text></View>} renderItem={({item})=><View style={{flexDirection:'row',alignItems:'flex-start',backgroundColor:'#f7f2fa',borderRadius:16,borderWidth:1,borderColor:'#ddd7e1'}}><Pressable accessibilityRole="button" accessibilityLabel={item.anchorTitle.trim()||item.anchorComicId} onPress={()=>onOpen(item)} style={{flex:1,flexDirection:'row',alignItems:'flex-start'}}><View style={{padding:8}}><View style={{width:84,height:112,borderRadius:10,overflow:'hidden'}}>{cover(item)}</View></View><View style={{flex:1,paddingTop:10,paddingBottom:10,paddingHorizontal:4}}><Text numberOfLines={1} style={{fontSize:12,color:'#49454f',marginBottom:2}}>▣  {sourceName(item.source).trim()||item.source}</Text><Text numberOfLines={1} style={{fontSize:12,color:'#49454f'}}>{item.keyword}</Text><Text numberOfLines={3} style={{fontSize:14,fontWeight:'700',color:'#1d1b20',marginTop:2}}>{item.anchorTitle.trim()||item.anchorComicId}</Text><Text style={{fontSize:12,color:'#49454f',marginTop:6}}>{localTime(item.createdAt)}</Text></View></Pressable><Pressable accessibilityRole="button" accessibilityLabel="删除书签" onPress={()=>onRemove(item)} style={{width:48,height:48,alignItems:'center',justifyContent:'center'}}><Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M4 7h16M9 4h6M7 7l1 13h8l1-13M10 10v7M14 10v7" fill="none" stroke="#49454f" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"/></Svg></Pressable></View>}/>;
}
