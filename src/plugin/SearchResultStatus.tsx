import React from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Pressable, View } from 'react-native';

/** 首次请求状态占满结果区；没有到末页的空列表仍允许继续翻页。 */
export function SearchResultEmpty({pending,failed,error,hasReachedMax,onRetry,dark=false}:{dark?:boolean;pending:boolean;failed:boolean;error:string;hasReachedMax:boolean;onRetry:()=>void}){
 if(!pending&&!failed&&!hasReachedMax)return null;
 return <View style={{flex:1,justifyContent:'center',alignItems:'center',padding:16}}>{pending?<ActivityIndicator/>:failed?<><Text style={{fontSize:20,textAlign:'center',color:dark?'#e6e0e9':'#222'}}>{error}</Text><Pressable accessibilityRole="button" onPress={onRetry} style={{marginTop:10,paddingHorizontal:20,paddingVertical:10,borderRadius:20,backgroundColor:'#e8def8'}}><Text style={{color:'#1d192b'}}>重试</Text></Pressable></>:<Text style={{fontSize:20,color:dark?'#e6e0e9':'#222'}}>啥都没有</Text>}</View>;
}

/** 分页失败只重试下一页，末页和选择模式不再提供加载入口。 */
export function SearchResultFooter({hasItems,hasReachedMax,pending,failed,bookmarkPicking,onMore,disabled=false,dark=false}:{dark?:boolean;hasItems:boolean;hasReachedMax:boolean;pending:boolean;failed:boolean;bookmarkPicking:boolean;onMore:()=>void;disabled?:boolean}){
 if(pending)return <ActivityIndicator/>;
 if(bookmarkPicking||hasReachedMax)return hasItems?<View style={{alignItems:'center',padding:30}}><Text style={{fontSize:20,color:dark?'#e6e0e9':'#222'}}>没有更多了</Text></View>:null;
 return <Pressable accessibilityRole="button" disabled={disabled} onPress={onMore} style={{alignSelf:'center',padding:12,opacity:disabled?0.4:1}}><Text style={{color:dark?'#e6e0e9':'#222'}}>{failed?'加载更多失败，点击重试':'加载更多'}</Text></Pressable>;
}
