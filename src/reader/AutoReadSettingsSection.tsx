import React from 'react';
import { Text } from '../ui/AppText';
import { View } from 'react-native';
import Slider from '@react-native-community/slider';
import {ReaderSettingSwitch} from './ReaderControls';
import {useReaderSettingsPalette} from './readerSettingsTheme';
import type {AutoReadSettings} from './autoReadSettings';

/** 自动阅读的全局与本漫设置共用同一组控件，所有模式的参数始终可编辑。 */
export function AutoReadSettingsSection({settings,onChange,hidden=false}:{settings:AutoReadSettings;onChange:(patch:Partial<AutoReadSettings>)=>void;hidden?:boolean}) {
 const palette=useReaderSettingsPalette();
 const sliders:ReadonlyArray<{key:'distancePercent'|'columnMs'|'pageMs';label:string;min:number;max:number;step:number;unit:string}>=[
  {key:'distancePercent',label:'条漫滚动距离',min:10,max:100,step:1,unit:'% 屏幕高度'},
  {key:'columnMs',label:'条漫滚动间隔',min:300,max:5000,step:100,unit:'毫秒'},
  {key:'pageMs',label:'单页式滚动间隔',min:800,max:10000,step:100,unit:'毫秒'},
 ];
 return <View style={{flexBasis:'100%',gap:8}}><Text style={{fontSize:14,fontWeight:'700',color:palette.text,marginTop:8}}>自动阅读</Text>
  <ReaderSettingSwitch title="自动阅读" subtitle="开启后自动滚动" value={settings.enabled} onChange={enabled=>onChange({enabled})}/>
  {settings.enabled&&<><ReaderSettingSwitch title="隐藏暂停按钮" subtitle="自动阅读继续运行，但不显示阅读页上的暂停/播放按钮" value={settings.hidePause} onChange={hidePause=>onChange({hidePause})}/>
   <ReaderSettingSwitch title="平滑滚动" subtitle="条漫模式下连续匀速滚动，关闭则按间隔分段跳转" value={settings.smooth} onChange={smooth=>onChange({smooth})}/>
   {sliders.map(item=><View key={item.key} style={{borderRadius:12,backgroundColor:palette.card,paddingHorizontal:12,paddingTop:10,paddingBottom:4}}><Text style={{color:palette.text,fontSize:14}}>{item.label}　{settings[item.key]} {item.unit}</Text>{hidden?<View style={{height:40}}/>:<Slider accessibilityLabel={item.label} style={{width:'100%',height:40}} minimumValue={item.min} maximumValue={item.max} step={item.step} value={settings[item.key]} onValueChange={value=>onChange({[item.key]:value})}/>}</View>)}
  </>}
 </View>;
}
