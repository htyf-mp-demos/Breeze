import {useCalm,useThemeColors,setAmoled} from '../ui/useCalm';
import {SettingIcon,type SettingSymbol} from './SettingIcon';
import {languagePreference,resolveLanguage,saveLanguage,type Language,type LanguagePreference} from './language';
import {readEinkSettings,saveEinkSettings,type EinkSettings} from '../reader/einkRefresh';

import {useEinkFlash} from '../reader/useEinkFlash';
import {InfoDialog} from '../ui/InfoDialog';
import {setStartupTab,startupTab,visibleTabs,setTabVisible} from './mainTabs';
import {detailActions,readDetailActions,saveDetailAction} from './detailActions';
import messages from '../ui/infoMessages.json';
import React,{useEffect,useState} from 'react';
import { Text } from '../ui/AppText';
import { Pressable, ScrollView, StatusBar, Switch, View } from 'react-native';
import {SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import BottomSheet,{BottomSheetScrollView} from '@gorhom/bottom-sheet';
import {breezeStorage} from '../storage/storage';
import {readDisplaySettings,saveDisplaySettings,isDarkTheme,readAppThemeMode,saveAppThemeMode,type AppThemeMode} from '../reader/displaySettings';
import {readShowSubscriptions,saveShowSubscriptions,readShowSearchBookmark,saveShowSearchBookmark} from './appearanceSettings';
import {InTreeOverlay} from '../ui/InTreeOverlay';
import {SheetBackdrop} from '../ui/SheetBackdrop';
import {useSheetDismiss} from '../ui/useSheetDismiss';
import {MaskedKeywordStore} from '../plugin/maskedKeywords';
import {MaskedKeywordsDialog} from '../plugin/MaskedKeywordsDialog';
import {bookmarkProbeOptions,readBookmarkProbePages,saveBookmarkProbePages} from '../plugin/searchBookmarkFilter';
import {readRetryDownloadUntilSuccess,saveRetryDownloadUntilSuccess} from '../reader/downloadSettings';
import {readClickCoverToRead,saveClickCoverToRead,readAutoFollowOnCollect,saveAutoFollowOnCollect,readAutoCloudCollect,saveAutoCloudCollect} from './behaviorSettings';

const themes:readonly [AppThemeMode,string][]=[['system','跟随系统'],['light','浅色模式'],['dark','深色模式']];
function usePalette(dark:boolean){const c=useCalm(dark);return {...c,card:c.surface2,handle:c.hint}}
export function Shell({header,title,onBack,dark,focused,children}:{header?:(title:string)=>React.ReactNode;title:string;onBack:()=>void;dark:boolean;focused:boolean;children:React.ReactNode}){
 const c=useCalm(dark);useEffect(()=>{if(focused)StatusBar.setBarStyle(dark?'light-content':'dark-content');},[dark,focused]);
 return <SafeAreaView style={{flex:1,backgroundColor:c.bg}} edges={['top','bottom']}>{header?header(title):<View style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:16,gap:16}}><Pressable accessibilityRole="button" accessibilityLabel="返回" onPress={onBack} style={{minHeight:44,justifyContent:'center'}}><Text style={{color:c.accent,fontSize:16}}>‹ 返回</Text></Pressable><Text style={{fontSize:18,fontWeight:'600',color:c.text}}>{title}</Text></View>}<ScrollView contentContainerStyle={{alignItems:'center',paddingBottom:32}}><View style={{width:'100%',maxWidth:768}}>{children}</View></ScrollView></SafeAreaView>;
}
function Category({title,subtitle,icon,onPress,dark}:{title:string;subtitle:string;icon:SettingSymbol;onPress:()=>void;dark:boolean}){
 const c=useCalm(dark);
 return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityValue={{text:subtitle}} onPress={onPress}
  style={({pressed})=>({minHeight:68,paddingHorizontal:14,paddingVertical:13,flexDirection:'row',alignItems:'center',gap:12,backgroundColor:pressed?c.border:'transparent'})}>
  <View style={{width:36,height:36,borderRadius:11,backgroundColor:c.accent+'1C',alignItems:'center',justifyContent:'center'}}>
   <SettingIcon name={icon} color={c.accent} size={20}/>
  </View>
  <View style={{flex:1,gap:3}}>
   <Text style={{fontWeight:'500',fontSize:16,color:c.text}}>{title}</Text>
   <Text style={{fontSize:13,lineHeight:19,color:c.secondary}}>{subtitle}</Text>
  </View>
  <SettingIcon name="next" color={c.hint} size={20}/>
 </Pressable>;
}
/** 先展示已接通的设置分类；其余分类仍在迁移清单中。 */
export function GlobalSettingsScreen({header,locale='zh_CN',onEink,onStorage,onBack,onAppearance,onReader,onContentNetwork,onBehavior,onBookshelf,dark,focused,mode}:{header?:(title:string)=>React.ReactNode;locale?:Language;onEink:()=>void;onStorage:()=>void;onBack:()=>void;onAppearance:()=>void;onReader:()=>void;onContentNetwork:()=>void;onBehavior:()=>void;onBookshelf:()=>void;dark:boolean;focused:boolean;mode:AppThemeMode}){
 const t=messages[locale],a=t.appearance,ink=readEinkSettings(breezeStorage);
 const language={system:a.followSystemLanguage,zh_CN:a.languageZhCn,en_US:a.languageEnUs}[languagePreference(breezeStorage)];
 const refresh={none:t.ink.einkRefreshNone,whiteFlash:t.ink.einkRefreshWhite,fullFlash:t.ink.einkRefreshFull}[ink.refreshMode];
 return <Shell header={header} title={t.settings} onBack={onBack} dark={dark} focused={focused}>
  <SettingGroup icon="palette" dark={dark} title={t.detail.sectionDisplayAndReading}>
   <Category title={a.appearance} subtitle={language+' · '+t.theme[mode]} icon="palette" dark={dark} onPress={onAppearance}/>
   <Category title={t.reader.settings} subtitle={t.reader.readingMode+' · '+t.reader.doubleTapAction} icon="book" dark={dark} onPress={onReader}/>
   <Category title={t.ink.eink} subtitle={ink.enabled?t.ink.einkEnabled+' · '+refresh:t.ink.einkSubtitle} icon="ink" dark={dark} onPress={onEink}/>
  </SettingGroup>
  <SettingGroup icon="tune" dark={dark} title={t.detail.sectionGeneralAndNetwork}>
   <Category title={a.bookshelf} subtitle={a.bookshelfSubtitle} icon="shelf" dark={dark} onPress={onBookshelf}/>
   <Category title={a.appBehavior} subtitle={t.tabs.splashPage+' · '+a.appLock} icon="behavior" dark={dark} onPress={onBehavior}/>
   <Category title={a.contentAndNetwork} subtitle={a.maskedKeywords+' · '+a.proxy} icon="tune" dark={dark} onPress={onContentNetwork}/>
  </SettingGroup>
  <SettingGroup icon="storage" dark={dark} title={locale==='en_US'?'Data & Storage':'数据与存储'}>
   <Category title={locale==='en_US'?'Storage':'存储'} subtitle={locale==='en_US'?'Cache · Data import/export':'缓存 · 数据导入/导出'} icon="storage" dark={dark} onPress={onStorage}/>
  </SettingGroup>
 </Shell>
}
/** 对应原版显示分组，所有设置页面共享卡片间距和分组标题。 */
export function SettingGroup({icon,title,dark,children}:{icon?:SettingSymbol;title:string;dark:boolean;children:React.ReactNode}){
 const c=useCalm(dark);
 return <View style={{marginHorizontal:16,paddingTop:18}}>
 <View style={{flexDirection:'row',alignItems:'center',gap:8,marginHorizontal:4,marginBottom:8}}>
 {icon?<SettingIcon name={icon} color={c.secondary} size={17}/>:<View style={{height:17,width:4,borderRadius:2,backgroundColor:c.accent}}/>}
 <Text accessibilityRole="header" style={{fontWeight:'600',fontSize:16,color:c.text}}>{title}</Text></View>
 <View style={{borderRadius:18,borderWidth:1,borderColor:c.border,overflow:"hidden",backgroundColor:c.surface}}>{React.Children.toArray(children).map((child,i)=><React.Fragment key={i}>{i>0&&<View style={{height:1,marginLeft:62,backgroundColor:c.border}}/>}{child}</React.Fragment>)}</View></View>
}

/** 仅控制漫画详情操作区，隐藏全部按钮时保留顶栏的追更动作。 */
export function DetailSettingsScreen({dark,focused,onBack,locale}:{dark:boolean;focused:boolean;onBack:()=>void;locale:keyof typeof messages}){
 const [visible,setVisible]=useState(()=>readDetailActions(breezeStorage));
 const t=messages[locale].detail,c=useCalm(dark);
 return <Shell title={t.comicDetail} onBack={onBack} dark={dark} focused={focused}>
 <SettingGroup dark={dark} title={t.comicDetailActions}>
 {detailActions.map(name=>{
  const title=t[`comicDetailShow${name}`],subtitle=t[`comicDetailShow${name}Subtitle`];
  return <View key={name} style={{padding:14,flexDirection:'row',alignItems:'center',gap:12}}>
   <View style={{flex:1,gap:3}}><Text style={{fontSize:16,color:c.text}}>{title}</Text><Text style={{fontSize:14,color:c.secondary}}>{subtitle}</Text></View>
   <Switch accessibilityLabel={title} accessibilityHint={subtitle} value={visible.includes(name)} trackColor={{true:c.accent,false:c.hint}} onValueChange={value=>{saveDetailAction(breezeStorage,name,value);setVisible(readDetailActions(breezeStorage));}}/>
  </View>
 })}
 </SettingGroup></Shell>
}
function ThemeSheet({locale,visible,value,dark,onClose,onSelect}:{locale:Language;visible:boolean;value:AppThemeMode;dark:boolean;onClose:()=>void;onSelect:(mode:AppThemeMode)=>void}){
 const bottom=useSafeAreaInsets().bottom; const c=usePalette(dark),{sheet,close,onClosed}=useSheetDismiss(onClose,visible);
 return <InTreeOverlay fullScreen visible={visible} onRequestClose={()=>close()}><View style={{flex:1}}><BottomSheet ref={sheet} accessible={false} index={0} snapPoints={['42%']} enableDynamicSizing={false} enablePanDownToClose onClose={onClosed} backdropComponent={props=><SheetBackdrop {...props} label="关闭主题选择"/>} backgroundStyle={{backgroundColor:c.surface,borderRadius:24}} handleIndicatorStyle={{backgroundColor:c.handle,width:40}}><BottomSheetScrollView contentContainerStyle={{paddingHorizontal:24,paddingBottom:bottom+16}}><Text style={{fontSize:20,fontWeight:'600',color:c.text,marginVertical:12}}>{messages[locale].appearance.theme}</Text>{themes.map(([mode])=><Pressable key={mode} accessibilityRole="radio" accessibilityLabel={messages[locale].theme[mode]} accessibilityState={{checked:value===mode}} onPress={()=>close(()=>{onSelect(mode);onClose();})} style={{minHeight:52,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{fontSize:16,color:c.text}}>{messages[locale].theme[mode]}</Text>{mode===value&&<Text style={{color:c.accent}}>✓</Text>}</Pressable>)}<Pressable accessibilityRole="button" accessibilityLabel={messages[locale].cancel} onPress={()=>close()} style={{alignSelf:'flex-end',padding:12}}><Text style={{color:c.accent}}>{messages[locale].cancel}</Text></Pressable></BottomSheetScrollView></BottomSheet></View></InTreeOverlay>;
}
/** 已接通外观设置：主题、阅读安全区、详情布局和书签显示。 */
export function AppearanceSettingsScreen({onFont,onColor,onBack,focused,systemScheme,onDetail,systemLanguage='zh_CN'}:{onFont?:()=>void;onColor?:()=>void;onDetail:()=>void;systemLanguage?:Language;onBack:()=>void;focused:boolean;systemScheme:'light'|'dark'|null|undefined}){
 const [mode,setMode]=useState(()=>readAppThemeMode(breezeStorage)),[notch,setNotch]=useState(()=>breezeStorage.getString('reader:notchAdaptation')!=='false'),[details,setDetails]=useState(()=>breezeStorage.getString('bookshelf:detailLayout')==='true'),[bookmarks,setBookmarks]=useState(()=>readShowSearchBookmark(breezeStorage)),[choosing,setChoosing]=useState(false);
 const dark=isDarkTheme(mode,systemScheme),c=usePalette(dark);
 useEffect(()=>{if(!focused)return;setMode(readAppThemeMode(breezeStorage));setNotch(breezeStorage.getString('reader:notchAdaptation')!=='false');setDetails(breezeStorage.getString('bookshelf:detailLayout')==='true');setBookmarks(readShowSearchBookmark(breezeStorage));},[focused]);
 const [subscriptions,setSubscriptions]=useState(()=>readShowSubscriptions(breezeStorage));
 const [legacy,setLegacy]=useState(()=>breezeStorage.getString('appearance:legacyNavigation')==='true');
 const [badge,setBadge]=useState(()=>breezeStorage.getString('bookshelf:showFavoriteBadge')!=='false');
 const [locale,setLocale]=useState(()=>resolveLanguage(breezeStorage,systemLanguage));
 const [choosingLanguage,setChoosingLanguage]=useState(false);
 const t=messages[locale],a=t.appearance;
 const languages={system:a.followSystemLanguage,zh_CN:a.languageZhCn,en_US:a.languageEnUs};
 const selected=languagePreference(breezeStorage);
 const languagePicker=<>
  <Pressable onPress={()=>setChoosingLanguage(true)} accessibilityRole="button" accessibilityLabel={a.language} accessibilityValue={{text:languages[selected]}} style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,minHeight:72}}>
   <View style={{flex:1,gap:4}}><Text style={{fontSize:16,color:c.text}}>{a.language}</Text><Text style={{fontSize:14,color:c.secondary}}>{a.languageSubtitle}</Text></View>
   <Text style={{color:c.accent,maxWidth:'50%'}}>{languages[selected]} ▾</Text>
  </Pressable>
  {choosingLanguage&&<InfoDialog title={a.language} dark={dark} close={t.close} onClose={()=>setChoosingLanguage(false)}>
   {(Object.keys(languages) as LanguagePreference[]).map(lang=><Pressable key={lang} accessibilityRole="radio" accessibilityLabel={languages[lang]} accessibilityState={{checked:lang===selected}} onPress={()=>{saveLanguage(breezeStorage,lang);setLocale(resolveLanguage(breezeStorage,systemLanguage));setChoosingLanguage(false)}} style={{minHeight:48,justifyContent:'center'}}>
    <Text style={{color:lang===selected?c.accent:c.text}}>{languages[lang]}</Text>
   </Pressable>)}
  </InfoDialog>}
 </>;
 const [shown,setShown]=useState(()=>visibleTabs(breezeStorage)),labels=messages[locale].tabs;
 function toggleTab(tab:'home'|'cloud',value:boolean){setTabVisible(breezeStorage,tab,value);setShown(visibleTabs(breezeStorage));}
 const pluginHome={title:labels.showPluginHome,subtitle:labels.showPluginHomeSubtitle,icon:'⌂',value:shown.includes('home'),change:(value:boolean)=>toggleTab('home',value)};
 const pluginCloud={title:labels.showPluginCloudFavorite,subtitle:labels.showPluginCloudFavoriteSubtitle,icon:'☁',value:shown.includes('cloud'),change:(value:boolean)=>toggleTab('cloud',value)};
 const {black}=useThemeColors(),en=locale==='en_US';
 const switches=[{title:a.notchAdaptation,subtitle:a.notchAdaptationSubtitle,icon:'▯',value:notch,change:(value:boolean)=>{breezeStorage.set('reader:notchAdaptation',String(value));setNotch(value);}},{title:en?'AMOLED black':'纯黑模式',subtitle:en?'Use pure black background for AMOLED screens':'开启后使用纯黑背景，适配 AMOLED',icon:'◼',value:black,change:(value:boolean)=>setAmoled(breezeStorage,value)},{title:a.detailLayout,subtitle:a.detailLayoutSubtitle,icon:'☷',value:details,change:(value:boolean)=>{breezeStorage.set('bookshelf:detailLayout',String(value));setDetails(value);}},{title:a.showFavoriteBadge,subtitle:a.showFavoriteBadgeSubtitle,icon:'★',value:badge,change:(value:boolean)=>{breezeStorage.set('bookshelf:showFavoriteBadge',String(value));setBadge(value);}},pluginHome,pluginCloud,{title:a.useLegacyNavigationBar,subtitle:a.useLegacyNavigationBarSubtitle,icon:'▤',value:legacy,change:(value:boolean)=>{breezeStorage.set('appearance:legacyNavigation',String(value));setLegacy(value);}},{title:a.showSearchSubscription,subtitle:a.showSearchSubscriptionSubtitle,icon:'◉',value:subscriptions,change:(value:boolean)=>{saveShowSubscriptions(breezeStorage,value);setSubscriptions(value);}},{title:a.showSearchBookmark,subtitle:a.showSearchBookmarkSubtitle,icon:'♧',value:bookmarks,change:(value:boolean)=>{saveShowSearchBookmark(breezeStorage,value);setBookmarks(value);}}];
 return <><Shell title={a.appearance} onBack={onBack} dark={dark} focused={focused}><SettingGroup title={a.appearance} dark={dark}>{languagePicker}<View style={{minHeight:72,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:16}}><Text style={{width:24,textAlign:'center',fontSize:20,color:c.secondary}}>◐</Text><View style={{flex:1}}><Text style={{fontSize:16,color:c.text}}>{a.theme}</Text><Text style={{fontSize:14,color:c.secondary,marginTop:4}}>{a.themeSubtitle}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={locale==='zh_CN'?'选择主题模式':a.theme} accessibilityValue={{text:t.theme[mode]}} onPress={()=>setChoosing(true)} style={{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderRadius:12,backgroundColor:c.card}}><Text style={{color:c.text}}>{t.theme[mode]} ▾</Text></Pressable></View>{onColor&&<Category title={en?'Theme color':'主题颜色'} subtitle={en?'Choose primary color for the app':'选择主色，统一应用视觉'} icon="palette" onPress={onColor} dark={dark}/>}{onFont&&<Category title={en?'Font settings':'字体设置'} subtitle={en?'Customize display font':'自定义显示字体'} icon="font" onPress={onFont} dark={dark}/>}</SettingGroup><SettingGroup title={messages[locale].detail.content} dark={dark}>{switches.map(item=><React.Fragment key={item.title}>{item===pluginHome&&<Category title={messages[locale].detail.comicDetail} subtitle={messages[locale].detail.comicDetailSubtitle} icon="book" dark={dark} onPress={onDetail}/>}<View style={{minHeight:72,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:16}}><Text style={{width:24,textAlign:'center',fontSize:20,color:c.secondary}}>{item.icon}</Text><View style={{flex:1,paddingVertical:12}}><Text style={{fontSize:16,color:c.text}}>{item.title}</Text><Text style={{fontSize:14,color:c.secondary,marginTop:4}}>{item.subtitle}</Text></View><Switch accessibilityLabel={item.title} value={item.value} onValueChange={item.change} trackColor={{false:dark?'#77717b':'#aaa3ae',true:c.accent}}/></View></React.Fragment>)}</SettingGroup></Shell><ThemeSheet locale={locale} visible={choosing} value={mode} dark={dark} onClose={()=>setChoosing(false)} onSelect={value=>{saveAppThemeMode(breezeStorage,value);setMode(value);}}/></>;
}

const maskedStore=new MaskedKeywordStore(breezeStorage);
function ProbeSheet({visible,value,dark,onClose,onSelect}:{visible:boolean;value:number;dark:boolean;onClose:()=>void;onSelect:(value:number)=>void}){
 const c=usePalette(dark),insets=useSafeAreaInsets(),{sheet,close,onClosed}=useSheetDismiss(onClose,visible);
 return <InTreeOverlay fullScreen visible={visible} onRequestClose={()=>close()}><View style={{flex:1}}><BottomSheet ref={sheet} accessible={false} index={0} snapPoints={['55%']} enableDynamicSizing={false} enablePanDownToClose onClose={onClosed} backdropComponent={props=><SheetBackdrop {...props} label="关闭找回页数选择"/>} backgroundStyle={{backgroundColor:c.surface,borderRadius:24}} handleIndicatorStyle={{backgroundColor:c.handle,width:40}}><View style={{flex:1,paddingHorizontal:24}}><Text style={{fontSize:20,fontWeight:'600',color:c.text,marginVertical:12}}>向后找回页数</Text><BottomSheetScrollView style={{flex:1,minHeight:0}} showsVerticalScrollIndicator>{bookmarkProbeOptions.map(option=><Pressable key={option} accessibilityRole="radio" accessibilityLabel={`${option} 页`} accessibilityState={{checked:value===option}} onPress={()=>close(()=>{onSelect(option);onClose();})} style={{minHeight:52,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{fontSize:16,color:c.text}}>{option}</Text>{value===option&&<Text style={{color:c.accent}}>✓</Text>}</Pressable>)}</BottomSheetScrollView><Pressable accessibilityRole="button" accessibilityLabel="取消" onPress={()=>close()} style={{alignSelf:'flex-end',paddingHorizontal:12,paddingTop:12,paddingBottom:Math.max(12,insets.bottom+8)}}><Text style={{color:c.accent}}>取消</Text></Pressable></View></BottomSheet></View></InTreeOverlay>;
}
/** 内容和网络中已实现的搜索过滤、书签定位及下载重试设置。 */
export function ContentNetworkSettingsScreen({onBack,dark,focused}:{onBack:()=>void;dark:boolean;focused:boolean}){
 const c=usePalette(dark),[words,setWords]=useState(()=>maskedStore.list()),[showWords,setShowWords]=useState(false),[probe,setProbe]=useState(()=>readBookmarkProbePages(breezeStorage)),[selecting,setSelecting]=useState(false),[bookmarks,setBookmarks]=useState(()=>readShowSearchBookmark(breezeStorage)),[retry,setRetry]=useState(()=>readRetryDownloadUntilSuccess(breezeStorage));
 useEffect(()=>{if(!focused)return;setWords(maskedStore.list());setProbe(readBookmarkProbePages(breezeStorage));setBookmarks(readShowSearchBookmark(breezeStorage));setRetry(readRetryDownloadUntilSuccess(breezeStorage));},[focused]);
 return <><Shell title="内容与网络" onBack={onBack} dark={dark} focused={focused}><Text style={{fontSize:13,fontWeight:'600',color:c.accent,paddingTop:24,paddingBottom:8,paddingHorizontal:20}}>内容</Text><Category title="屏蔽关键词" subtitle="添加关键词，过滤不想看到的内容（仅搜索生效）" icon="block" dark={dark} onPress={()=>setShowWords(true)}/>{bookmarks&&<View style={{minHeight:72,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:16}}><Text style={{width:24,textAlign:'center',fontSize:20,color:c.secondary}}>⌕</Text><View style={{flex:1,paddingVertical:12}}><Text style={{fontSize:16,color:c.text}}>向后找回页数</Text><Text style={{fontSize:14,color:c.secondary,marginTop:4}}>跳转后锚点不在本页时，向后最多翻几页找（再向前找 1 页）</Text></View><Pressable accessibilityRole="button" accessibilityLabel="选择向后找回页数" accessibilityValue={{text:String(probe)}} onPress={()=>setSelecting(true)} style={{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderRadius:12,backgroundColor:c.card}}><Text style={{color:c.text}}>{probe} ▾</Text></Pressable></View>}<View style={{height:1,backgroundColor:c.border,marginTop:8}}/><Text style={{fontSize:13,fontWeight:'600',color:c.accent,paddingTop:24,paddingBottom:8,paddingHorizontal:20}}>网络</Text><View style={{minHeight:72,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:16}}><Text style={{width:24,textAlign:'center',fontSize:20,color:c.secondary}}>↓</Text><View style={{flex:1,paddingVertical:12}}><Text style={{fontSize:16,color:c.text}}>下载失败后持续重试</Text><Text style={{fontSize:14,color:c.secondary,marginTop:4}}>下载失败时持续重试直到成功；返回 404 或空数据时停止重试</Text></View><Switch accessibilityLabel="下载失败后持续重试" value={retry} onValueChange={value=>{saveRetryDownloadUntilSuccess(breezeStorage,value);setRetry(value);}} trackColor={{false:dark?'#77717b':'#aaa3ae',true:c.accent}}/></View></Shell><ProbeSheet visible={selecting} value={probe} dark={dark} onClose={()=>setSelecting(false)} onSelect={value=>{saveBookmarkProbePages(breezeStorage,value);setProbe(value);}}/>{showWords&&<MaskedKeywordsDialog words={words} onAdd={value=>setWords(maskedStore.add(value))} onRemove={value=>setWords(maskedStore.remove(value))} onClose={()=>setShowWords(false)}/>}</>;
}

/** 已支持的应用行为：左手操作位置和详情封面续读。 */
/** 开屏页只列出可见标签，滚动区末端留出系统手势区域。 */
function StartupPicker({dark,locale}:{dark:boolean;locale:keyof typeof messages}){
 const c=useCalm(dark),t=messages[locale],insets=useSafeAreaInsets();
 const [value,setValue]=useState(()=>startupTab(breezeStorage)),[open,setOpen]=useState(false);
 const {sheet,close,onClosed}=useSheetDismiss(()=>setOpen(false),open);
 return <>
  <Pressable onPress={()=>setOpen(true)} accessibilityRole="button" accessibilityLabel={t.tabs.splashPage} accessibilityValue={{text:t.navigation[value]}} style={{flexDirection:'row',alignItems:'center',padding:16,gap:12,minHeight:72}}>
   <View style={{flex:1,gap:4}}><Text style={{color:c.text,fontSize:16}}>{t.tabs.splashPage}</Text><Text style={{color:c.secondary,fontSize:14}}>{t.tabs.splashPageSubtitle}</Text></View>
   <Text style={{color:c.accent}}>{t.navigation[value]} ▾</Text>
  </Pressable>
  {open&&<InTreeOverlay visible fullScreen onRequestClose={()=>close()}><View style={{flex:1}}>
   <BottomSheet ref={sheet} index={0} snapPoints={['55%']} enableDynamicSizing={false} enablePanDownToClose onClose={onClosed} backdropComponent={props=><SheetBackdrop {...props} label={t.close}/>} backgroundStyle={{backgroundColor:c.surface}}>
    <BottomSheetScrollView contentContainerStyle={{paddingHorizontal:20,paddingBottom:16+insets.bottom}}>
    <Text accessibilityRole="header" style={{fontWeight:'600',fontSize:18,color:c.text,marginVertical:12}}>{t.tabs.splashPage}</Text>
    {visibleTabs(breezeStorage).map(tab=><Pressable key={tab} accessibilityRole="radio" accessibilityLabel={t.navigation[tab]} accessibilityState={{checked:tab===value}} onPress={()=>close(()=>{setStartupTab(breezeStorage,tab);setValue(tab);setOpen(false);})} style={{minHeight:52,flexDirection:'row',alignItems:'center'}}>
      <Text style={{color:c.text,fontSize:16,flex:1}}>{t.navigation[tab]}</Text>{tab===value&&<Text style={{color:c.accent}}>✓</Text>}
    </Pressable>)}
    <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={()=>close()} style={{alignSelf:'flex-end',padding:14,minHeight:44}}><Text style={{color:c.accent}}>{t.close}</Text></Pressable>
    </BottomSheetScrollView>
   </BottomSheet>
  </View></InTreeOverlay>}
 </>
}
export function AppBehaviorSettingsScreen({onBack,dark,focused,locale='zh_CN'}:{locale?:keyof typeof messages;onBack:()=>void;dark:boolean;focused:boolean}){
 const c=usePalette(dark),[left,setLeft]=useState(()=>breezeStorage.getString('reader:leftHandMode')==='true'),[cover,setCover]=useState(()=>readClickCoverToRead(breezeStorage)),[autoFollow,setAutoFollow]=useState(()=>readAutoFollowOnCollect(breezeStorage)),[autoCloud,setAutoCloud]=useState(()=>readAutoCloudCollect(breezeStorage));
 useEffect(()=>{if(!focused)return;setLeft(breezeStorage.getString('reader:leftHandMode')==='true');setCover(readClickCoverToRead(breezeStorage));setAutoFollow(readAutoFollowOnCollect(breezeStorage));setAutoCloud(readAutoCloudCollect(breezeStorage));},[focused]);
 const options=[{title:'收藏自动追更',subtitle:'开启后收藏漫画时将自动加入追更列表',icon:'♧',value:autoFollow,change:(value:boolean)=>{saveAutoFollowOnCollect(breezeStorage,value);setAutoFollow(value);}},{title:'本地收藏自动云收藏',subtitle:'开启后本地收藏成功、且云端未收藏时自动触发一次云收藏',icon:'☁',value:autoCloud,change:(value:boolean)=>{saveAutoCloudCollect(breezeStorage,value);setAutoCloud(value);}},{title:'左手优化',subtitle:'开启后将悬浮按钮等操作按钮移到屏幕左侧',icon:'☚',value:left,change:(value:boolean)=>{breezeStorage.set('reader:leftHandMode',String(value));setLeft(value);}},{title:'点击封面开始阅读',subtitle:'在漫画详情页点击封面直接开始阅读',icon:'☝',value:cover,change:(value:boolean)=>{saveClickCoverToRead(breezeStorage,value);setCover(value);}}];
 return <Shell title="应用行为" onBack={onBack} dark={dark} focused={focused}><Text style={{fontSize:13,fontWeight:'600',color:c.accent,paddingTop:24,paddingBottom:8,paddingHorizontal:20}}>应用行为</Text><StartupPicker dark={dark} locale={locale}/>{options.map(item=><View key={item.title} style={{minHeight:72,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:16}}><Text style={{width:24,textAlign:'center',fontSize:20,color:c.secondary}}>{item.icon}</Text><View style={{flex:1,paddingVertical:12}}><Text style={{fontSize:16,color:c.text}}>{item.title}</Text><Text style={{fontSize:14,color:c.secondary,marginTop:4}}>{item.subtitle}</Text></View><Switch accessibilityLabel={item.title} value={item.value} onValueChange={item.change} trackColor={{false:dark?'#77717b':'#aaa3ae',true:c.accent}}/></View>)}</Shell>;
}

/** 对应全局墨水屏适配。阅读器和设置共用刷新周期、阶段和显示偏好。 */
export function EinkSettingsScreen({dark,focused,onBack,locale,detected}:{dark:boolean;focused:boolean;onBack:()=>void;locale:keyof typeof messages;detected:boolean}){
 const [ink,setInk]=useState(()=>readEinkSettings(breezeStorage));
 const [choice,choose]=useState<'refreshMode'|'autoRefreshTurns'|null>(null);
 const flash=useEinkFlash(),c=useCalm(dark),t=messages[locale].ink;
 const labels={none:t.einkRefreshNone,whiteFlash:t.einkRefreshWhite,fullFlash:t.einkRefreshFull};
 const update=(patch:Partial<EinkSettings>)=>{
  const next={...ink,...patch,detectionHandled:true};
  if(patch.enabled)saveDisplaySettings(breezeStorage,{...readDisplaySettings(breezeStorage),noAnimation:true,einkOptimization:true});
  saveEinkSettings(breezeStorage,next);setInk(next);
 };
 function toggle(key:'enabled'|'noRouteTransition'|'noScrollBounce'|'noLoadingSpinner'|'showRefreshButton',label:string,hint:string){
  return <View style={{flexDirection:'row',alignItems:'center',padding:14,gap:12}}>
   <View style={{flex:1,gap:4}}><Text style={{fontSize:16,color:c.text}}>{label}</Text><Text style={{fontSize:14,color:c.secondary}}>{hint}</Text></View>
   <Switch accessibilityLabel={label} accessibilityHint={hint} value={ink[key]} onValueChange={value=>update({[key]:value})} trackColor={{true:c.accent,false:c.hint}}/>
  </View>;
 }
 const period=(n:number)=>n===0?t.einkAutoRefreshOff:String(n);
 const options=choice==='refreshMode'?(['none','whiteFlash','fullFlash'] as const):[0,2,3,5,8,10,15,20];
 return <><Shell title={t.einkPageTitle} dark={dark} focused={focused} onBack={onBack}>
  <SettingGroup dark={dark} title={t.eink}>
   <Text style={{padding:14,color:c.text}}>{detected?t.einkDetected:t.einkNotDetected}</Text>
   {toggle('enabled',t.einkEnabled,t.einkEnabledSubtitle)}
  </SettingGroup>
  {ink.enabled&&<>
   <SettingGroup dark={dark} title={t.einkSectionAnimation}>
    {toggle('noRouteTransition',t.einkNoRouteTransition,t.einkNoRouteTransitionSubtitle)}
    {toggle('noScrollBounce',t.einkNoScrollBounce,t.einkNoScrollBounceSubtitle)}
   </SettingGroup>
   <SettingGroup dark={dark} title={t.einkSectionLoading}>
    {toggle('noLoadingSpinner',t.einkNoSpinner,t.einkNoSpinnerSubtitle)}
   </SettingGroup>
   <SettingGroup dark={dark} title={t.einkSectionRefresh}>
    <Category title={t.einkRefreshMode} subtitle={labels[ink.refreshMode]+' · '+t.einkRefreshHint} dark={dark} icon="contrast" onPress={()=>choose('refreshMode')}/>
    <Category title={t.einkAutoRefreshTurns} subtitle={period(ink.autoRefreshTurns)} dark={dark} icon="refresh" onPress={()=>choose('autoRefreshTurns')}/>
    {toggle('showRefreshButton',t.einkShowRefreshButton,t.einkShowRefreshButtonSubtitle)}
    {ink.refreshMode!=='none'&&<Pressable accessibilityRole="button" accessibilityLabel={t.einkRefreshNow} onPress={()=>flash.start(ink.refreshMode,readDisplaySettings(breezeStorage).einkDelayMs)} style={{padding:16,minHeight:48}}><Text style={{color:c.accent}}>{t.einkRefreshNow}</Text></Pressable>}
   </SettingGroup>
  </>}
 </Shell>
 {choice&&<InfoDialog title={choice==='refreshMode'?t.einkRefreshMode:t.einkAutoRefreshTurns} dark={dark} close={messages[locale].close} onClose={()=>choose(null)}>
  {options.map(value=><Pressable key={value} accessibilityRole="radio" accessibilityState={{checked:ink[choice]===value}} style={{minHeight:46,justifyContent:'center'}} onPress={()=>{update(typeof value==='number'?{autoRefreshTurns:value}:{refreshMode:value});choose(null);}}>
   <Text style={{color:ink[choice]===value?c.accent:c.text}}>{typeof value==='number'?period(value):labels[value]}</Text>
  </Pressable>)}
 </InfoDialog>}
 {flash.color&&<View pointerEvents="none" style={{position:'absolute',inset:0,backgroundColor:flash.color}}/>}
 </>;
}
