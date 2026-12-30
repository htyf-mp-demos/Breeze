import {ColumnViewport,columnAnchorConfig} from './reader/columnViewport';
import {localComicEntry,localComicSource} from './reader/localComicEntry';
import {useReaderActivity} from './reader/useReaderActivity';
import {normalizeTab,startupTab,visibleTabs} from './settings/mainTabs';
import {readDetailActions} from './settings/detailActions';
import {infoLocale,systemLanguage} from './ui/infoLocale';
import {AboutPage,ChangelogPage} from './ui/InfoPages';
import {ReaderChrome} from './reader/ReaderChrome';
import {useCalm,refreshTheme} from './ui/useCalm';
import {FontSettingsScreen} from './settings/FontSettingsScreen';
import {FontProvider} from './ui/AppText';
import {userFonts} from './settings/htyfFonts';
import {ThemeColorScreen} from './settings/ThemeColorScreen';
import {calm,latestTag,seenKey} from './ui/breezeInfo';
import {capsuleRightInset} from './ui/capsule';
import {subscribeLayoutTransition} from './navigation/layoutTransition';
import {readShelfDisplay,saveShelfDisplay,shelfGrid} from './reader/shelfDisplay';
import {followOnCollection} from './reader/followOnCollection';
import {readClickCoverToRead,readAutoFollowOnCollect,readAutoCloudCollect} from './settings/behaviorSettings';
import {autoCloudOnLocalFavorite} from './reader/autoCloudOnLocalFavorite';
import {ReaderSettingsBridge} from './settings/readerSettingsBridge';
import {savePageEdit} from './reader/htyfComicPageEdit';
import {ComicEditScreen} from './reader/ComicEditScreen';
import {editLocked} from './reader/comicEdit';
import {DetailTools} from './reader/DetailTools';
import {resolveEditPage,changeComicCover} from './reader/htyfComicCoverEdit';
import {comicDirectory,saveComicExports,recoverReaderExports} from './storage/htyfBackup';
import {StorageSettingsScreen} from './settings/StorageSettingsScreen';
import {hasDownloadRecovery,recoverDownloadBackup} from './storage/htyfDownloadBackup';
import {useCacheStartup} from './storage/useCacheStartup';
import {imageCache} from './storage/htyfCache';
import {EinkSettingsScreen,DetailSettingsScreen,GlobalSettingsScreen,AppearanceSettingsScreen,ContentNetworkSettingsScreen,AppBehaviorSettingsScreen} from './settings/SettingsScreens';
import {readShowSearchBookmark} from './settings/appearanceSettings';
import {SyncSettingsScreen} from './sync/SyncSettingsScreen';
import {htyfReaderSync} from './sync/htyfReaderSync';
import {AutoReaderSync} from './sync/autoReaderSync';
import {readSyncSettings} from './sync/syncSettings';
import {subscribeAutoSyncRequest,subscribeReaderSync,subscribeSourceRestore,subscribeSettingsRestore} from './sync/readerSyncEvents';
import {reconcileFavoritePath} from './reader/reconcileFavoritePath';
import {DetailScrollRestore} from './reader/detailScrollRestore';
import {DetailRouteView} from './reader/DetailRouteView';
import {DetailNavigation,detailDepthForNavigation} from './reader/detailNavigation';
import {detailRouteAction} from './reader/detailRouteAction';
import {detailListRouteAction} from './reader/detailListRouteAction';
import {DetailListRouteBridge,DetailListRouteView} from './reader/detailListRouteBridge';
import {DetailListNavigation} from './reader/detailListNavigation';
import {streamChapterAvailable} from './reader/streamChapterAvailability';
import {detailRecommendations,recommendationCardWidth} from './reader/detailRecommendations';
import {DetailPreview,type DetailPreviewHandle} from './reader/DetailPreviewView';
import {retryCoverImage} from './reader/retryCover';
import {CoverImage} from './reader/CoverImage';
import {CommentsView} from './comments/CommentsView';
import {toggleDetailLike} from './reader/detailLike';
import {ReaderControlBar,ReaderSettingsSheet,ReaderSettingButton,ReaderSettingChoices,ReaderSettingSwitch} from './reader/ReaderControls';
import {readerSettingsPalettes,useReaderSettingsPalette} from './reader/readerSettingsTheme';
import {AutoReadSettingsSection} from './reader/AutoReadSettingsSection';
import {PreloadSettingsSection} from './reader/PreloadSettingsSection';
import {ReaderRouteBridge} from './reader/readerRouteBridge';
import {notifyLayoutTransition} from './navigation/layoutTransition';
import {ReaderNavigation} from './reader/readerNavigation';
import {ReaderRouteView} from './reader/ReaderRouteView';
import {ManagedRouteView} from './navigation/ManagedRouteView';
import {closePluginManagementRoutes} from './navigation/pluginManagementNavigation';
import {BookmarkRouteLifecycle} from './navigation/bookmarkRouteLifecycle';
import {aggregateBackAction,aggregateResultBackAction,keepSearchOriginOnSourceChange,searchFlowAction,shouldOpenSearchAfterSourceChange,shouldPopRestoredSearchFlow} from './navigation/aggregateNavigation';
import {useImplicitSearchFlow} from './navigation/useImplicitSearchFlow';
import {SearchFlowNavigation} from './navigation/searchFlowNavigation';
import {cancelLoginSlider,finishPluginLogin,pluginLoginOrigin,resolveLoginSlider,type LoginOrigin} from './navigation/pluginLoginNavigation';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {DetailChapterRow,DetailOperationCards,DetailReadCard} from './reader/DetailOperationCards';
import {detailTheme} from './reader/detailTheme';
import {OfflineChapterList,type OfflineChapterListHandle} from './reader/OfflineChapterList';
import {ChapterSelectionBar} from './reader/ChapterSelectionBar';
import {DetailFloatingReadButton} from './reader/DetailFloatingReadButton';
import {FavoriteFolderPicker} from './reader/FavoriteFolderPicker';
import {DEFAULT_SOURCE_ID,initializeDefaultSource} from './plugin/defaultSource';
import {NavigationContainer,NavigationIndependentTree,useIsFocused,useNavigation,useNavigationState} from '@react-navigation/native';
import {createStackNavigator,type StackNavigationProp,type StackScreenProps} from '@react-navigation/stack';
import {initialHomeSource,saveHomeSource} from './plugin/homeSourceMemory';
import {InTreeOverlay,InTreeOverlayProvider,useOverlayIsOpen,useConfirmDialog} from './ui/InTreeOverlay';
import {useSheetDismiss} from './ui/useSheetDismiss';
import {SheetBackdrop} from './ui/SheetBackdrop';
import BottomSheet,{BottomSheetFlatList,BottomSheetFooter,type BottomSheetFlatListMethods,type BottomSheetFooterProps} from '@gorhom/bottom-sheet';
import {runComicImportFlow} from './reader/comicImportFlow';
import {pickHtyfComicZip,recoverHtyfComicZipCopies} from './reader/htyfComicZipPicker';
import {recoverHtyfComicImportStages,stageHtyfComicImport} from './reader/htyfComicImportStage';
import {importExternalComic} from './reader/htyfExternalComic';
import {importHtyfStagedComic} from './reader/htyfComicImport';
import type {MainTab} from './navigation/MainNavigation';
import {MainTabRoutes,ShelfTabRoutes} from './navigation/TabRoutes';
import {TabNavigationBridge,tabTargetForScreen} from './navigation/tabNavigationBridge';
import {FocusedRouteContent} from './navigation/FocusedRouteContent';
import {ShelfTabs,type ShelfTab} from './reader/ShelfTabs';
import {DownloadShelfFilterDialog} from './reader/DownloadShelfFilterDialog';
import {initialShelfSort,remembersShelfSort,saveShelfSort,setRemembersShelfSort,readShelfHome,type ShelfSortMode} from './reader/shelfSortSettings';
import {BookshelfSettingsScreen} from './reader/BookshelfSettingsScreen';
import {ShelfSortSettingsDialog} from './reader/ShelfSortSettingsDialog';
import {initialHistoryShelfQuery} from './reader/historyShelfQuery';
import {HistoryShelfView} from './reader/HistoryShelfView';
import {availableShelfSourceIds,downloadShelfSourceOptions,reconcileShelfSourceChange} from './reader/shelfSourceFilter';
import {FavoriteShelfView,initialFavoriteShelfQuery} from './reader/FavoriteShelfView';
import {createHtyfFolderShelfStore} from './reader/htyfFolderShelfStore';
import {detectFollowChapters,withFollowRuntime} from './reader/followCheck';
import {visibleFollows} from './reader/followList';
import {FollowStore,unreadFollowCount} from './reader/followStore';
import type {FollowRecord} from './sync/followRecord';
import {PendingSourceAction} from './plugin/pendingSourceAction';
import {PluginWarmup} from './plugin/pluginWarmup';
import {RuntimeDisposer} from './plugin/runtimeDisposer';
import {parseHomeTabs,type HomeTab} from './plugin/homeScenes';
import Clipboard from '@react-native-clipboard/clipboard';
import {detailActionType,detailMetadata,detailSearchAction,detailListAction} from './reader/detailMetadata';
import {planOfflineDetailAction} from './reader/offlineDetailAction';
import {shouldHandleReaderBack} from './reader/readerBack';
import {sourceLoadingPolicy} from './reader/sourceLoadingPolicy';
import {parseDiscoverWeb} from './plugin/discoverWeb';
import {discoverSearchPayload,isDiscoverDialogVisible} from './plugin/discoverFunctions';
import {DiscoverFunctionRouteBridge,DiscoverFunctionRouteView} from './navigation/discoverFunctionRouteBridge';
import {detailChapterGroups,detailChapterSections} from './reader/detailChapterGroups';
import {htyfDownloadQueue} from './reader/htyfDownloadQueue';
import infoMessages from './ui/infoMessages.json';
import {cancellableChapters,findChapterDownloadTask,type DownloadTask} from './reader/downloadQueue';
import {downloadPermission, selectedDownloadChapters, selectedDownloadedIds} from './reader/chapterDownloadSelection';
import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import { Text, TextInput } from './ui/AppText';
import { ActivityIndicator, AppState, BackHandler, Dimensions, FlatList, Image, Keyboard, NativeEventEmitter, NativeModules, Platform, Pressable, ScrollView, SectionList, StatusBar, StyleSheet, useColorScheme, useWindowDimensions, View, type FlatListProps } from 'react-native';
import {ComicTitleOverlay} from './reader/ComicTitleOverlay';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import jssdk from '@htyf-mp/js-sdk';
import Slider from '@react-native-community/slider';
import {getBrand,getDevice,getManufacturer,getModel,getPowerState} from 'react-native-device-info';
import {loadReaderFont} from './reader/readerFonts';
import {BIKA_PLUGIN_ID, JM_PLUGIN_ID, getBuiltinBundle} from './plugin/builtinPlugins';
import {openHtyfBuiltinPlugin,openHtyfComicPlugin,inspectHtyfPlugin} from './plugin/htyfPluginRuntime';
import {PluginRegistry,installPluginFromUrl,type InstalledPlugin} from './plugin/pluginRegistry';
import {importLocalPlugin} from './plugin/localPluginImport';
import {removeInstalledPlugin} from './plugin/removeInstalledPlugin';
import {clearPluginCache,inspectDiscoverPlugin} from './plugin/htyfPluginRuntime';
import {PluginManagement} from './plugin/PluginManagement';
import {readPluginDebug,writePluginDebug} from './plugin/pluginDebug';
import {PluginDetailPage} from './plugin/PluginDetailPage';
import {PluginStore} from './plugin/PluginStore';
import {fetchCloudCatalog,installCloudPlugin} from './plugin/cloudCatalog';
import {PluginInvocationError} from './plugin/bundleDispatcher';
import {loadPluginSettings,commitPluginSetting,requiresPluginWebLogin,type PluginSettings} from './plugin/pluginSettings';
import {PluginSettingsView} from './plugin/PluginSettingsView';
import {StandalonePluginSettings} from './plugin/StandalonePluginSettings';
import {PluginWebLoginRouteView} from './navigation/PluginWebLoginRouteView';
import {DiscoverWebView} from './plugin/DiscoverWebView';
import {SearchHistoryView} from './plugin/SearchHistoryView';
import {scheduleStartupChecks} from './reader/startupChecks';
import {useSearchSubscriptions} from './plugin/useSearchSubscriptions';
import {SearchSubscriptionList} from './plugin/SearchSubscriptionList';
import {SubscriptionClient} from './plugin/subscriptionClient';
import {checkSubscription,type SearchSubscription} from './plugin/searchSubscription';
import {readShowSubscriptions} from './settings/appearanceSettings';
import {SearchResultActions} from './plugin/SearchResultActions';
import {SearchBookmarkStore,type SearchBookmark} from './plugin/searchBookmarkStore';
import {SearchBookmarkFilterDialog} from './plugin/SearchBookmarkFilterDialog';
import {SearchBookmarkList} from './plugin/SearchBookmarkList';
import {SearchBookmarkReveal} from './plugin/searchBookmarkReveal';
import {readBookmarkProbePages,saveBookmarkProbePages,visibleSearchBookmarks} from './plugin/searchBookmarkFilter';
import {replaySearchBookmark,searchResultItemKey} from './plugin/searchBookmarkReplay';
import {SearchResultScroll,canLoadSearchPage,isSearchNearBottom} from './plugin/searchResultScroll';
import {SearchResultEmpty,SearchResultFooter} from './plugin/SearchResultStatus';
import {SearchResultBar} from './plugin/SearchResultBar';
import {SearchInputBar} from './plugin/SearchInputBar';
import {makeSearchAttempt,makeSearchRetry,type SearchAttempt} from './plugin/searchAttempt';
import {searchResultGrid} from './plugin/searchResultGrid';
import {searchDetailColumns,searchDetailText} from './plugin/searchDetailLayout';
import {historyListItem,downloadListItem,favoriteListItem} from './reader/storedComicLayout';
import {DownloadShelfView,initialDownloadShelfQuery} from './reader/DownloadShelfView';
import {SourceSelector} from './plugin/SourceSelector';
import {MultiSourceSelector} from './plugin/MultiSourceSelector';
import {hasHomeCapability} from './plugin/homeCapabilities';
import {PluginHomeView,PluginScene,PluginFunctionPage,PluginFunctionDialog,type PluginHomeHandle,type PluginSceneHandle} from './plugin/PluginHomeView';
import {AggregateSearchView} from './plugin/AggregateSearchView';
import type {AggregateItems,AggregateSource} from './plugin/aggregateSearch';
import {SearchHistoryStore} from './plugin/searchHistory';
import {filterMaskedComics,MaskedKeywordStore} from './plugin/maskedKeywords';
import {MaskedKeywordsDialog} from './plugin/MaskedKeywordsDialog';
import {AdvancedSearchDialog} from './plugin/AdvancedSearchDialog';
import {loadAdvancedSearch,type AdvancedSearch} from './plugin/advancedSearch';
import {FavoritePromptDialog} from './plugin/FavoritePromptDialog';
import {runFavoriteWorkflow} from './plugin/favoriteWorkflow';
import {parseWebLogin,type WebLoginConfig} from './plugin/webLogin';
import {createWebLoginSession} from './navigation/webLoginSession';
import {PluginUnauthorizedError,type ComicPluginRuntime} from './plugin/unifiedComicPlugin';
import {settingsLogins} from './navigation/settingsLoginSessions';
import {fetchLoginCaptcha, getLoginBundle, submitLogin, type LoginBundle, type LoginField} from './plugin/login';
import {SliderCaptchaView} from './plugin/SliderCaptchaView';
import {getOnlineComicDetail, searchOnlineComics} from './reader/onlineComic';
import {fetchHtyfReadSnapshot} from './reader/htyfReadSnapshot';
import {ChapterPrefetch,chapterBoundaryStatus,type ChapterPrefetchStatus} from './reader/chapterPrefetch';
import {ChapterCommitGate} from './reader/chapterCommitGate';
import {ReaderEventGate} from './reader/readerEventGate';
import {beginChapterBoundary,chapterEntryPage} from './reader/chapterBoundary';
import {ChapterPullTracker} from './reader/chapterPull';
import {columnRestoreAttempt,columnRestoreProbe,columnRestoreReached} from './reader/columnRestoration';
import {PageSliderInteraction} from './reader/pageSliderInteraction';
import {buildChapterStream,chapterStreamSlotKey,initialChapterSlot,remapStreamPosition,mapStreamDoublePageToggle,seedChapterSlot,observeStreamSlot,visibleChapterSlots,columnVisibleBoundaries,type StreamChapter,type StreamObservation,type StreamPosition,type StreamSeed,type StreamSlot} from './reader/chapterStream';
import {SourceGate} from './plugin/sourceGate';
import {fitDoublePageImage} from './reader/doublePageFit';
import {batteryGlyph,batteryLabel,networkGlyph,networkLabel,readerClock,readReaderInfoSettings,saveReaderInfoSettings,type ReaderInfoSettings} from './reader/readerInfoSettings';
import {EinkTurnCounter,isEinkDevice,readEinkSettings,saveEinkSettings,type EinkSettings} from './reader/einkRefresh';
import {useEinkFlash} from './reader/useEinkFlash';
import {imagePreviewInsets} from './reader/imagePreviewInsets';
import {infoCapsuleOffset,infoVerticalOffset} from './reader/infoPlacement';
import {clearComicPreference,hasComicPreference,readComicPreference,resolveComicDoubleTapSettings,writeComicPreference,type ComicPreference} from './reader/comicPreference';
import {hideReaderStatusBar,readerTopPadding,readerBottomPadding} from './reader/systemBars';
import {chapterPickerCurrentRow,chapterPickerRows,chapterPickerListHeight,nextPickerProbeOffset,type ChapterPickerRow} from './reader/chapterPickerRows';
import {ImagePrefetch,nextStreamPrefetchPages} from './reader/imagePrefetch';
import type {AssetVersionLease} from './storage/assetFiles';
import {pageImageRequest} from './reader/pageImageRequest';
import {longPressPageInWindow} from './reader/longPressPage';
import {readerImageFailure} from './reader/readerImageFailure';
import {ReadyReaderImages} from './reader/readyReaderImages';
import {ReaderImageLoadSession} from './reader/readerImageLoadSession';
import {saveHtyfReaderImage} from './reader/htyfImageAlbum';
import {knownJmSource, needsImageRefresh} from './reader/imageRevision';
import {readPreloadSettings,savePreloadSettings,type PreloadSettings} from './reader/preloadSettings';
import {autoDoubleChange,isReaderTablet,OrientationController,readReaderOrientation,type ReaderOrientation} from './reader/orientationController';
import {createHtyfReadImageService} from './reader/htyfReadImageService';
import {findHtyfAsset} from './reader/htyfAssetStore';
import {breezeStorage} from './storage/storage';
import {hasReadChapter,markChapterRead} from './reader/readChapter';
import {ReaderHistorySampler} from './reader/readerHistorySampler';
import {ReadHistoryStore, resolveHistoryChapter, resolveOfflineHistory, type ReadHistory} from './reader/readHistory';
import {buildDoublePageSlots} from './reader/slots';
import {pageAfterDoublePageToggle,slotForStoredPage, storedPageForSlot} from './reader/readerLayout';
import {columnTapOffset,resolveTapAction,shouldToggleReaderMenu, type TapPageTurnMode} from './reader/gesture';
import {ReaderZoom,type ReaderZoomControls} from './reader/ReaderZoom';
import {MorePage} from './ui/MorePage';
import {DownloadTaskScreen} from './reader/DownloadTaskScreen';
import {SyncConfigScreen} from './sync/SyncConfigScreen';
import {DiscoverPage} from './plugin/DiscoverPage';
import {DiscoverHeader} from './plugin/DiscoverHeader';
import {PluginOrderSheet} from './plugin/PluginOrderSheet';
import {columnViewabilityConfig} from './reader/columnViewability';
import {restoreStoredComicMetadata} from './reader/restoreStoredComicMetadata';
import type {DoubleTapMode} from './reader/tapCoordinator';
import {useAutoRead} from './reader/useAutoRead';
import {canAdvanceAutoRead,nextAutoColumnOffset,nextAutoPage} from './reader/autoRead';
import {readAutoReadSettings,saveAutoReadSettings,type AutoReadSettings} from './reader/autoReadSettings';
import {floatingReaderControlPlacement} from './reader/floatingReaderControls';
import {readDisplaySettings,saveDisplaySettings,readerBackground,readerFilterOpacity,constrainedReaderWidth,readAppThemeMode,saveAppThemeMode,isDarkTheme,type AppThemeMode,type DisplaySettings} from './reader/displaySettings';
import {FavoriteStore, type FavoriteComic} from './reader/favoriteStore';
import {offlineLibrary,serialOffline,removeHtyfComicDownloadFiles,recoverHtyfComicDownloadCleanups,recoverHtyfComicImports} from './reader/htyfOfflineLibrary';
import {deleteDownloadShelfSelection} from './reader/deleteDownloadShelfSelection';
import {deleteHtyfDownloadedChapter} from './reader/htyfDeleteDownloadedChapter';
import {downloadedChapterIds,isChapterDownloadedInIds,findDownloadedChapterForReading,offlineChapterSnapshot, type OfflineComic} from './reader/offlineLibrary';
import {readRetryDownloadUntilSuccess,saveRetryDownloadUntilSuccess} from './reader/downloadSettings';
import type {OnlineChapter} from './reader/chapterAdapter';
import type {ReadPage, ReadSnapshot} from './reader/readSnapshot';

type Runtime = Awaited<ReturnType<typeof openHtyfBuiltinPlugin>>;
type SearchResult = Awaited<ReturnType<typeof searchOnlineComics>>;
type Detail = Awaited<ReturnType<typeof getOnlineComicDetail>>;
type MainScreen='home'|'cloudFavorites'|'history'|'favorites'|'downloads'|'discover'|'more';
type Screen = MainScreen | 'detailList' | 'search' | 'offlineDetail' | 'detail' | 'reader';
type DetailOrigin = 'discover' | 'detail' | 'detailList' | 'aggregate' | 'search' | 'home' | 'cloudFavorites' | 'history' | 'favorites' | 'follows';
type ReadMode = 'column' | 'ltr' | 'rtl';
type SearchOrigin=MainScreen|'subscriptions'|'bookmarks'|'aggregate'|'detail'|'offlineDetail'|null;
type DetailReturnState={scrollOffset:number;detail:Detail;comic:{id:string;title:string};origin:DetailOrigin;target?:string;history:ReadHistory|null;favorite:boolean;cloudFavorite:boolean;liked:boolean;reversed:boolean;descriptionExpanded:boolean;collapsed:Set<string>;keyword:string;lastSearch:string;extern:Record<string,unknown>;results:SearchResult|null;searchOrigin:SearchOrigin;searchResultFromInput:boolean;homeSearchInput:boolean;singleSearchInput:boolean};
type DetailListParent=DetailReturnState|{kind:'offline';record:OfflineComic};
const historyStore = new ReadHistoryStore(breezeStorage);
const favoriteStore = new FavoriteStore(breezeStorage);
const followStore = new FollowStore(breezeStorage);
const searchHistoryStore = new SearchHistoryStore(breezeStorage);
const searchBookmarkStore = new SearchBookmarkStore(breezeStorage);
const maskedKeywordStore = new MaskedKeywordStore(breezeStorage);
const pluginRegistry = new PluginRegistry(breezeStorage);
const pluginRuntimeListeners=new Set<(id:string,removed?:boolean)=>void>();
async function deleteManagedPlugin(item:InstalledPlugin){
 await removeInstalledPlugin({item,registry:pluginRegistry,storage:breezeStorage,queue:htyfDownloadQueue,
  store:createHtyfFolderShelfStore(),offline:offlineLibrary,history:historyStore,favorites:favoriteStore,
  removeFiles:comic=>removeHtyfComicDownloadFiles({...comic,downloadRoot:jssdk.getDocumentDir()+'/breeze/download'}),
  clearCache:clearPluginCache});
 for(const listener of pluginRuntimeListeners)listener(item.id,true);
}
function InstalledManagement({item,dark,english,busy,onChanged,onRemoved}:{onRemoved:()=>void;item:InstalledPlugin;dark:boolean;english:boolean;busy:boolean;onChanged:(notice:string,reload:boolean)=>void}){
 const [debug,setDebug]=useState(()=>readPluginDebug(breezeStorage,item.id));
 return <PluginManagement remove={async()=>{await deleteManagedPlugin(item);onRemoved();}} item={item} dark={dark} english={english} busy={busy} debug={debug}
   saveDebug={next=>{writePluginDebug(breezeStorage,item.id,next);setDebug(next);}}
   update={(url,isCurrent)=>{
    const options={registry:pluginRegistry,inspect:inspectHtyfPlugin,builtinIds:[],expected:item,isCurrent};
    return url===null?importLocalPlugin(options):installPluginFromUrl({...options,url});
   }}
   onChanged={(notice,reload)=>{
    if(reload)for(const listener of pluginRuntimeListeners)listener(item.id);
    onChanged(notice,reload);
   }}/>;
}

const ReaderFontContext=React.createContext(false);
const readerFontName='BreezeReaderPacifico';

function message(error: unknown): string { return error instanceof PluginInvocationError && error.rawMessage.trim() ? error.rawMessage : error instanceof Error ? error.message : String(error); }
function object(value: unknown): Record<string, unknown> { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}; }

/** 胶囊仅影响与其相交的标题行，不改变下方内容布局。 */
function Header({title, back, action, dark=false,settingsLocale,tools}: {tools?:React.ReactNode;settingsLocale?:"zh_CN"|"en_US";title: string; back?: () => void; action?: {label:string;onPress:()=>void;disabled?:boolean;icon?:React.ReactNode};dark?:boolean}) {
  const view = useRef<React.ComponentRef<typeof View>>(null);
  const [rightInset, setRightInset] = useState(0);
  const measurement=useRef(0);
  const window=useWindowDimensions(),safe=useSafeAreaInsets();
  const measure=useCallback(()=>{
    const ticket=++measurement.current;
    view.current?.measureInWindow((x,y,width,height)=>{
      if(ticket!==measurement.current||width<=0||height<=0)return;
      // 整宽页面转场中 x 仍在变化。取到达终点后的标题栏边界，避免滚入胶囊下方。
      const left=Math.abs(width-window.width)<1?0:x;
      setRightInset(capsuleRightInset({left,right:left+width,top:y,bottom:y+height},jssdk.getMenuButtonBoundingClientRect()));
    });
  },[window.width]);
  // Native Stack 入场时 measureInWindow 包含横向位移，待转场结束后再取稳定坐标。
  useEffect(()=>{
    const timers=[0,100,250,500,1200].map(ms=>setTimeout(measure,ms));
    const off=subscribeLayoutTransition(measure);
    return()=>{measurement.current++;timers.forEach(clearTimeout);off();};
  },[measure,title,window.width,window.height,safe.top,safe.right]);
  const c=useCalm(dark);
  if(settingsLocale){
    return <View ref={view} onLayout={measure} style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:6,backgroundColor:c.bg}}>
      <Pressable accessibilityRole="button" accessibilityLabel={settingsLocale==='en_US'?'Back':'返回'} onPress={back} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:30,color:c.text}}>‹</Text></Pressable>
      <Text numberOfLines={1} accessibilityRole="header" style={{fontWeight:'600',fontSize:19,flex:1,color:c.text,marginRight:tools?4:rightInset}}>{title}</Text>{tools&&<View style={{marginRight:rightInset}}>{tools}</View>}
    </View>;
  }
  return <View ref={view} onLayout={measure} style={[styles.header,{backgroundColor:c.bg}]}>
    {back && <Pressable accessibilityRole="button" onPress={back} style={styles.back}><Text style={[styles.action,dark&&{color:'#d0bcff'}]}>‹ 返回</Text></Pressable>}
    <Text numberOfLines={1} style={[styles.headerTitle,dark&&{color:'#e6e0e9'}, action ? {flex:1} : {marginRight: rightInset}]}>{title}</Text>
    {action&&<Pressable accessibilityRole="button" accessibilityLabel={action.label} disabled={action.disabled} onPress={action.onPress} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center',marginRight:rightInset,opacity:action.disabled?0.4:1}}>{action.icon??<Text style={{fontSize:19,color:dark?'#fff':'#333'}}>☰</Text>}</Pressable>}
  </View>;
}

function Button({label, onPress, disabled, dark=false}: {label: string; onPress: () => void; disabled?: boolean;dark?:boolean}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, dark&&{backgroundColor:'#4f378b'}, disabled && styles.disabled]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

/** 封面与正文共用图源获取和本地缓存，但不执行 JM 页面反混淆。 */
function ComicCover({cover,comicId,source,images,width=72,height=104,borderRadius=8,onPreview,previewLabel,chapterId='',resizeMode='cover'}:{cover:Record<string,unknown>;comicId:string;source:string;images:ReturnType<typeof createHtyfReadImageService>|null;width?:number;height?:number;borderRadius?:number;onPreview?:(uri:string)=>void;previewLabel?:string;chapterId?:string;resizeMode?:'cover'|'contain'}) {
  const [uri,setUri]=useState(''),[status,setStatus]=useState<'loading'|'ready'|'error'|'missing'>('loading'),[attempt,setAttempt]=useState(0),[errorMessage,setErrorMessage]=useState('');
  const imageLease=useRef<AssetVersionLease|undefined>(undefined);
  const url=String(cover.url ?? ''),path=String(cover.path ?? ''),extern=object(cover.extern);
  useEffect(()=>{let active=true;const controller=new AbortController();setUri('');setStatus('loading');setErrorMessage('');
    if(!path.trim()){setStatus('missing');return()=>{active=false;controller.abort();};}
    const load=images?images.get({url,path,comicId,chapterId,isCover:true,extern,signal:controller.signal}):findHtyfAsset({from:source,path,comicId,chapterId,isCover:true},{download:`${jssdk.getDocumentDir()}/breeze/download`,cache:`${jssdk.getCachesDir()}/breeze/images`}).then(item=>item?.path ?? '404');
    load.then(local=>{if(!active)return;if(local==='404'||local==='nopic-Male.gif'){setStatus('missing');return;}const path=local.startsWith('file://')?local.slice(7):local;imageLease.current=images?.watchCacheVersion(path);setUri(`file://${path}`);},()=>{if(active)setStatus('error');});
    return()=>{active=false;controller.abort();imageLease.current?.release();imageLease.current=undefined;};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[images,source,comicId,chapterId,url,path,attempt]);
  return <CoverImage resizeMode={resizeMode} uri={uri} status={status} width={width} height={height} borderRadius={borderRadius} onLoad={()=>setStatus('ready')} onError={()=>setStatus('error')} onPreview={onPreview} previewLabel={previewLabel} errorMessage={errorMessage} onRetry={()=>{setStatus('loading');setUri('');void retryCoverImage(uri,images?local=>images.removeCorruptCache({path,comicId,chapterId,isCover:true},local,imageLease.current?.version):undefined,()=>setAttempt(value=>value+1)).then(retried=>{if(!retried){setUri(uri);setErrorMessage('本地封面无法显示');setStatus('error');}},()=>{setUri(uri);setErrorMessage('清理缓存失败，请重试');setStatus('error');});}}/>;
}

/** 与源漫画网格一致：三行标题覆盖在 3:4 封面下沿。 */
// 书架收藏本身不重复标星。使用原有 MMKV 身份，避免仅按漫画 ID 跨图源误判。
function FavoriteBadge({source,id}:{source:string;id:string}){
 if(breezeStorage.getString('bookshelf:showFavoriteBadge')==='false'||!favoriteStore.get(source,id))return null;
 return <View pointerEvents="none" accessibilityLabel="已收藏" style={{position:'absolute',left:6,top:6,width:24,height:24,borderRadius:12,backgroundColor:'#ffffffeb',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:15,color:'#f59e0b'}}>★</Text></View>;
}

function ComicGridCard({showBadge=true,cover,comicId,title,source,images,width,onPress,onLongPress}:{showBadge?:boolean;cover:Record<string,unknown>;comicId:string;title:string;source:string;images:ReturnType<typeof createHtyfReadImageService>|null;width:number;onPress:()=>void;onLongPress?:()=>void}){
 const height=width/0.75;
 return <Pressable accessibilityRole="button" accessibilityLabel={title||comicId} onPress={onPress} onLongPress={onLongPress} style={{width,height,borderRadius:5,overflow:'hidden'}}><ComicCover cover={cover} comicId={comicId} source={source} images={images} width={width} height={height} borderRadius={5}/><ComicTitleOverlay title={title||comicId}/>{showBadge&&<FavoriteBadge source={source} id={comicId}/>}</Pressable>;
}

/** 源版详细布局：封面右侧显示作者及最多两组元数据。 */
function ComicDetailRow({showBadge=true,item,source,images,width,onPress,onLongPress,dark=false}:{showBadge?:boolean;dark?:boolean;item:{id:string;title:string;data:Record<string,unknown>};source:string;images:ReturnType<typeof createHtyfReadImageService>|null;width:number;onPress:()=>void;onLongPress?:()=>void}){
 const {author,pills}=searchDetailText(item.data);
 return <Pressable accessibilityRole="button" accessibilityLabel={item.title||item.id} onPress={onPress} onLongPress={onLongPress} style={{width,alignSelf:'center',maxWidth:720,minHeight:165,padding:6,borderRadius:8,backgroundColor:dark?'#2b2930':'#f2f0f5',flexDirection:'row',gap:10}}><View style={{borderRadius:6,overflow:'hidden'}}><ComicCover cover={object(item.data.cover)} comicId={item.id} source={source} images={images} width={114} height={153}/>{showBadge&&<FavoriteBadge source={source} id={item.id}/>}</View><View style={{flex:1}}><Text numberOfLines={3} style={{fontSize:14,fontWeight:'700',color:dark?'#e6e0e9':'#222'}}>{item.title}</Text>{!!author&&<Text numberOfLines={2} style={{fontSize:12,color:dark?'#cac4d0':'#555',marginTop:6}}>{author}</Text>}{pills.length>0&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:6}}>{pills.map((pill,index)=><Text key={index} style={{fontSize:12,color:'#4a3b65',backgroundColor:'#e8def8',borderRadius:999,paddingHorizontal:8,paddingVertical:2}}>{pill}</Text>)}</View>}</View></Pressable>;
}

/** 下载记录没有可用图源时也展示保存的简介与元数据。 */
function OfflineComicMetadataView({metadata,comicId,source,onCopy,onAction,dark=false}:{dark?:boolean;metadata:OfflineComic['comicMetadata'];comicId:string;source:string;onCopy:(value:string)=>void;onAction:(action:Record<string,unknown>)=>void}){
  const [expanded,setExpanded]=useState(false),colors=detailTheme(dark);
  if(!metadata)return null;
  const info=detailMetadata({...metadata}),description=metadata.description;
  return <View style={{gap:12}}>
    {info.titleMeta.length>0&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{info.titleMeta.map((label,index)=><Pressable key={`${label.name}-${index}`} style={[styles.detailChip,dark&&{backgroundColor:colors.chip}]} onLongPress={()=>onCopy(label.copyText)}><Text style={[styles.itemTitle,dark&&{color:colors.text}]}>{label.name}</Text></Pressable>)}</View>}
    {info.metadata.map((group,index)=><View key={`${group.name}-${index}`} style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8}}><Text style={[styles.itemTitle,dark&&{color:colors.text}]}>{group.name}</Text>{group.values.map((label,i)=><Pressable key={`${label.name}-${i}`} style={[styles.detailChip,dark&&{backgroundColor:colors.chip}]} onPress={()=>onAction(label.action)} onLongPress={()=>onCopy(label.copyText)}><Text style={[styles.itemTitle,dark&&{color:colors.text}]}>{label.name}</Text></Pressable>)}</View>)}
    {!!description.trim()&&<View><Text style={[styles.section,dark&&{color:colors.text}]}>简介</Text><Text style={[styles.description,dark&&{color:colors.secondary}]} numberOfLines={expanded?undefined:5}>{description}</Text>{description.length>90&&<Button dark={dark} label={expanded?'收起':'展开全文'} onPress={()=>setExpanded(value=>!value)}/>}</View>}
    {!!info.creator.name.trim()&&<Pressable style={styles.row} onPress={()=>{if(info.creator.action.type!=='openWeb')onAction(info.creator.action);}}><ComicCover cover={info.creator.avatar} comicId={comicId} source={source} images={null} width={40} height={40}/><Text style={[styles.itemTitle,dark&&{color:colors.text}]}>{info.creator.name}</Text></Pressable>}
  </View>;
}

/** 聚合页按图源复用独立运行时加载封面，离开结果集时释放。 */
function AggregateCards({source,items,onOpen}:{source:AggregateSource;items:AggregateItems;onOpen:(source:AggregateSource,id:string,title:string)=>void}){
 const [coverRuntime,setCoverRuntime]=useState<Runtime|null>(null);
 useEffect(()=>{let active=true,opened:Runtime|null=null;const controller=new AbortController();setCoverRuntime(null);void (source.bundle?openHtyfComicPlugin(source.id,source.bundle,controller.signal):openHtyfBuiltinPlugin(source.id,controller.signal)).then(value=>{opened=value;if(active)setCoverRuntime(value);else value.dispose();},()=>{});return()=>{active=false;controller.abort();opened?.dispose();};},[source]);
 const images=useMemo(()=>coverRuntime?createHtyfReadImageService({pluginId:source.id,plugin:coverRuntime.imagePlugin,pluginBundle:coverRuntime.bundle,roots:{download:`${jssdk.getDocumentDir()}/breeze/download`,cache:`${jssdk.getCachesDir()}/breeze/images`}}):null,[coverRuntime,source.id]);
 return <ScrollView horizontal>{items.map((item,index)=><View key={`${item.id}-${index}`} style={{marginRight:10}}><ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={source.id} images={images} width={112} onPress={()=>onOpen(source,item.id,item.title)}/></View>)}</ScrollView>;
}

/** 将长按位置换算到实际渲染项，兼容安全区与阅读视口缩放。 */
function ReaderItemPressable({onLongPressStart,onMeasuredLongPress,...props}:Omit<React.ComponentProps<typeof Pressable>,'onLongPress'> & {onLongPressStart:()=>void;onMeasuredLongPress:(pageX:number,left:number,width:number)=>void}) {
  const ref=useRef<React.ComponentRef<typeof View>>(null),active=useRef(true);
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  return <Pressable {...props} ref={ref} onLongPress={event=>{onLongPressStart();const pageX=event.nativeEvent.pageX;ref.current?.measureInWindow((left,_top,width)=>{if(active.current)onMeasuredLongPress(pageX,left,width);});}}/>;
}

function ReaderImage({page, readyImages, einkActive=false,einkDelayMs=120,noLoadingSpinner=false, displayNumber, comicId, chapterId, images, viewport, imageWidth, background, offlineOnly=false,seamSide}: {page: ReadPage; readyImages:ReadyReaderImages<ReadPage>; einkActive?:boolean; einkDelayMs?:number; noLoadingSpinner?:boolean; displayNumber:number; comicId: string; chapterId: string; images: ReturnType<typeof createHtyfReadImageService>; viewport?: {width: number; height: number}; imageWidth?:number; background:string; offlineOnly?:boolean;seamSide?:'left'|'right'}) {
  const {width} = useWindowDimensions();
  const readerFontLoaded=React.useContext(ReaderFontContext);
  const [uri, setUri] = useState('');
  const [decoding,setDecoding]=useState(false);
  const [ratio, setRatio] = useState(1.4);
  const [error, setError] = useState('');
  const [notFound,setNotFound]=useState(false);
  const [attempt, setAttempt] = useState(0);
  const [corruptPath,setCorruptPath]=useState('');
  const imageLease=useRef<AssetVersionLease|undefined>(undefined);
  const imageSession=useRef<ReaderImageLoadSession<ReadPage>|null>(null);
  const [einkMask,setEinkMask]=useState(false);
  useLayoutEffect(()=>{if(!einkActive||!uri){setEinkMask(false);return;}setEinkMask(true);const timer=setTimeout(()=>setEinkMask(false),Math.max(50,Math.min(500,einkDelayMs)));return()=>clearTimeout(timer);},[einkActive,einkDelayMs,uri]);
  useEffect(() => {
    let active = true;const controller=new AbortController();
    const session=new ReaderImageLoadSession(page,readyImages,setRatio);imageSession.current=session;
    setUri('');setDecoding(false); setError('');setNotFound(false);setCorruptPath('');
    images.get({...pageImageRequest(page,comicId,chapterId,offlineOnly),signal:controller.signal}).then(path => {
      if (!active) return;
      if (path === '404') {setNotFound(true);return;}
      if (path === 'nopic-Male.gif') {setError('图片不可用');return;}
      const localPath=path.startsWith('file://')?path.slice(7):path;imageLease.current=images.watchCacheVersion(localPath);
      const local = `file://${localPath}`;
      Image.getSize(local,(w,h)=>session.success(local,w,h),()=>{});
      setDecoding(true);setUri(local);
    }).catch(e => {if (active) {const failure=readerImageFailure(e);if(failure.notFound)setNotFound(true);else setError(failure.message);}});
    return () => {active=false;controller.abort();imageLease.current?.release();imageLease.current=undefined;session.dispose();if(imageSession.current===session)imageSession.current=null;};
  }, [page, comicId, chapterId, images, readyImages, attempt,offlineOnly]);
  const displayWidth=imageWidth ?? width;
  const size=viewport ?? {width:displayWidth,height:Math.max(1,displayWidth*ratio)};
  if (notFound) return <Image accessibilityLabel="图片不存在" source={require('./assets/404.png')} resizeMode="stretch" style={size}/>;
  if (error) return <Pressable onPress={() => {void (async()=>{if(corruptPath){try{const removed=await images.removeCorruptCache({path:page.path,comicId,chapterId,storageChapterId:page.storageChapterId,offlineOnly,jmDecoded:page.offlineJmDecoded},corruptPath,imageLease.current?.version);if(!removed){setError('本地图片无法显示，请检查下载文件');return;}}catch(e){setError(message(e));return;}}setAttempt(v=>v+1);})();}} style={[styles.imagePlaceholder,{width:displayWidth,backgroundColor:background},viewport]}><Text style={{color:background==='#ffffff'?'#000':'#fff',fontSize:20,textAlign:'center'}}>{error}{'\n加载失败，点击重试'}</Text></Pressable>;
  if (!uri) return <View style={[styles.imagePlaceholder,{width:displayWidth,backgroundColor:background},viewport]}><Text style={{fontSize:150,color:background==='#ffffff'?'#000':'#fff',...(readerFontLoaded?{fontFamily:readerFontName}:{})}}>{displayNumber}</Text></View>;
  const fitted=viewport&&seamSide?fitDoublePageImage(viewport.width,viewport.height,ratio,seamSide):null;
  const session=imageSession.current;
  const image=<Image source={{uri}} onLoad={event=>{const source=event.nativeEvent.source;session?.success(uri,source.width,source.height);}} onLoadEnd={()=>{if(session?.isActive())setDecoding(false);}} onError={() => {if(!session?.fail())return;setDecoding(false);setCorruptPath(uri.startsWith('file://')?uri.slice(7):uri);setError('图片无法显示');setUri('');}} resizeMode="contain" style={fitted?{position:'absolute',...fitted}:{...size,backgroundColor:background}} />;
  return <View style={{...size,backgroundColor:background}}>{image}{decoding&&<View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,backgroundColor:background,alignItems:'center',justifyContent:'center'}}>{!noLoadingSpinner&&<ActivityIndicator accessibilityLabel="图片加载中" color={background==='#ffffff'?'#999':'#777'} size="small"/>}</View>}{einkMask&&<View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,backgroundColor:'#fff'}}/>}</View>;
}

function ReaderTransition({slot,background,column,shortEdge,status='ready'}:{slot:Extract<StreamSlot,{kind:'transition'|'boundary'}>;background:string;column:boolean;shortEdge:number;status?:'hidden'|'loading'|'ready'|'error'}) {
  const color=background==='#ffffff'?'#000000':'#ffffff';
  const prior=slot.kind==='boundary'?slot.chapter:slot.previous;
  const previous=slot.kind==='boundary'&&slot.direction==='previous'?(slot.previousTitle?.trim()||`第 ${slot.chapter.index} 章`):(prior.snapshot.epName.trim()||`第 ${prior.index+1} 章`);
  const next=slot.kind==='boundary'?(slot.nextTitle.trim()||`第 ${slot.nextIndex+1} 章`):(slot.chapter.snapshot.epName.trim()||`第 ${slot.chapter.index+1} 章`);
  const label=status==='loading'?'加载中...':status==='error'?'加载失败，点击重试':status==='hidden'?'继续翻页加载':'加载完成';
  const gap=column?24:34;
  return <View accessible accessibilityLabel={`${previous}，${label}，${next}`} style={{width:column?shortEdge:'100%',height:column?shortEdge:undefined,minHeight:column?0:320,alignSelf:'center',paddingHorizontal:column?16:24,justifyContent:'center',alignItems:'center'}}>
    <Text numberOfLines={2} style={{color,opacity:.78,fontSize:22,fontWeight:'500',textAlign:'center'}}>{previous}</Text>
    <View style={{flexDirection:'row',alignItems:'center',marginVertical:gap}}>{status==='loading'?<ActivityIndicator color={color} size="small"/>:<Text style={{color,fontSize:20}}>{status==='ready'?'✓':status==='error'?'↻':'→'}</Text>}<Text style={{color,fontSize:20,fontWeight:'500',marginLeft:10,textAlign:'center'}}>{label}</Text></View>
    <Text numberOfLines={2} style={{color,fontSize:28,fontWeight:'700',textAlign:'center'}}>{next}</Text>
  </View>;
}

/** 阅读器内的单图预览；保留底层阅读位置并由宿主处理胶囊层。 */
function ReaderImageViewer({uri,onClose}:{uri:string;onClose:()=>void}) {
  const [saving,setSaving]=useState(false);
  const edges=imagePreviewInsets(useSafeAreaInsets());
  const save=async()=>{if(saving)return;setSaving(true);try{await saveHtyfReaderImage(uri);await jssdk.showToast({title:'图片已保存到相册',type:'success'});}catch(error){await jssdk.showToast({title:message(error),type:'error'});}finally{setSaving(false);}};
  return <View accessibilityViewIsModal style={{position:'absolute',top:0,bottom:0,left:0,right:0,zIndex:100,elevation:100,backgroundColor:'#000'}}>
    <ReaderZoom doubleTapMode="zoom" onDoubleMenu={()=>{}} filterOpacity={0}>{(_locked,_reset,tap,cancel)=><Pressable style={{flex:1}} onPress={event=>{const {pageX:x,pageY:y}=event.nativeEvent;tap({x,y},()=>{});}} onLongPress={cancel}><Image source={{uri}} resizeMode="contain" style={{width:'100%',height:'100%'}}/></Pressable>}</ReaderZoom>
    <Pressable accessibilityRole="button" accessibilityLabel="关闭图片" onPress={onClose} style={{position:'absolute',top:edges.top,left:edges.left,padding:12}}><Text style={{color:'#fff',fontSize:24}}>×</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="保存图片到相册" accessibilityState={{disabled:saving}} disabled={saving} onPress={()=>void save()} style={{position:'absolute',right:edges.right,bottom:edges.bottom,padding:12}}><Text style={{color:'#fff',fontSize:18}}>{saving?'保存中…':'保存'}</Text></Pressable>
  </View>;
}

function ReaderInfoOverlay({settings,page,total,transition,rootHasTopInset}:{settings:ReaderInfoSettings;page:number;total:number;transition:boolean;rootHasTopInset:boolean}) {
  const insets=useSafeAreaInsets(),window=useWindowDimensions();
  const panel=useRef<React.ComponentRef<typeof View>>(null);
  const correction=useRef(0);const [offset,setOffset]=useState(0);
  const [time,setTime]=useState(()=>readerClock(new Date()));
  const [network,setNetwork]=useState<{type:string;isConnected:boolean|null}|null>(null);
  const [battery,setBattery]=useState<{batteryLevel?:number;batteryState?:string}|null>(null);
  const [fontsReady,setFontsReady]=useState(false);
  useEffect(()=>{let active=true;void Promise.all([loadReaderFont('BreezeReaderMono',require('./assets/JetBrainsMonoNL-Regular.ttf')),loadReaderFont('BreezeMaterialIcons',require('react-native-vector-icons/Fonts/MaterialIcons.ttf'))]).then(()=>{if(active)setFontsReady(true);}).catch(()=>{});return()=>{active=false;};},[]);
  useEffect(()=>{if(!settings.showTime)return;setTime(readerClock(new Date()));const timer=setInterval(()=>setTime(readerClock(new Date())),1000);return()=>clearInterval(timer);},[settings.showTime]);
  useEffect(()=>{if(!settings.showNetwork)return;let active=true,revision=0;const unsubscribe=jssdk.addNetworkListener(state=>{revision++;if(active)setNetwork(state);});void jssdk.getNetworkState().then(state=>{if(active&&revision===0)setNetwork(state);}).catch(()=>{});return()=>{active=false;unsubscribe();};},[settings.showNetwork]);
  useEffect(()=>{if(!settings.showBattery)return;let active=true,revision=0;const accept=(state:{batteryLevel?:number;batteryState?:string})=>{if(active)setBattery(state);};const refresh=()=>{const current=revision;void getPowerState().then(state=>{if(active&&current===revision)accept(state);}).catch(()=>{});};const emitter=new NativeEventEmitter(NativeModules.RNDeviceInfo);const power=emitter.addListener('RNDeviceInfo_powerStateDidChange',state=>{revision++;accept(state);});const app=AppState.addEventListener('change',state=>{if(state==='active')refresh();});refresh();const timer=setInterval(refresh,60000);return()=>{active=false;clearInterval(timer);power.remove();app.remove();};},[settings.showBattery]);
  const pageText=transition?'章节切换':`${Math.max(1,Math.min(total,page))}/${Math.max(1,total)}`;
  const batteryText=typeof battery?.batteryLevel==='number'&&battery.batteryLevel>=0&&battery.batteryLevel<=1?`${Math.round(battery.batteryLevel*100)}%`:'电量未知';
  const parts=[settings.showPage?pageText:'',settings.showNetwork?networkLabel(network):'',settings.showBattery?batteryLabel(battery):'',settings.showTime?time:''].filter(Boolean);
  const measure=()=>{panel.current?.measureInWindow((x,y,width,height)=>{const r=jssdk.getMenuButtonBoundingClientRect();const baseY=y-correction.current;const next=infoCapsuleOffset({left:x,top:baseY,right:x+width,bottom:baseY+height},r);correction.current=next;setOffset(old=>old===next?old:next);});};
  useEffect(()=>{const timer=setTimeout(measure,100);return()=>clearTimeout(timer);},[settings.vertical,settings.topInStatusBar,settings.horizontal,settings.edge,settings.fontSize,window.width,window.height,insets.top,insets.bottom,insets.left,insets.right,rootHasTopInset,parts.join(' ')]);
  if(!parts.length)return null;
  const sideExtra=Platform.OS==='ios'?22:12;
  const horizontal=settings.horizontal==='center'?{left:0,right:0,alignItems:'center' as const}:settings.horizontal==='left'?{left:insets.left+settings.edge+sideExtra}:{right:insets.right+settings.edge+sideExtra};
  const isTop=settings.vertical==='top';
  const distance=infoVerticalOffset(isTop,settings.topInStatusBar,settings.edge,insets.top,insets.bottom,rootHasTopInset,Platform.OS==='ios');
  const vertical=isTop?{top:distance}:{bottom:distance};
  const textStyle={color:'#fff',fontSize:settings.fontSize,...(fontsReady?{fontFamily:'BreezeReaderMono'}:{})};
  const icon=(glyph:number,fallback:string)=><Text style={fontsReady?{color:'#fff',fontSize:settings.fontSize+1,fontFamily:'BreezeMaterialIcons'}:textStyle}>{fontsReady?String.fromCodePoint(glyph):fallback}</Text>;
  return <View pointerEvents="none" style={{position:'absolute',...horizontal,...vertical,transform:[{translateY:offset}]}}><View ref={panel} onLayout={measure} accessible accessibilityLabel={parts.join('，')} style={{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:`rgba(0,0,0,${settings.opacity/100})`,borderRadius:10,paddingHorizontal:10,paddingVertical:5}}>{settings.showPage&&<Text style={textStyle}>{pageText}</Text>}{settings.showNetwork&&icon(networkGlyph(network),networkLabel(network))}{settings.showBattery&&<View style={{flexDirection:'row',alignItems:'center',gap:2}}>{icon(batteryGlyph(battery),'') }<Text style={textStyle}>{batteryText}</Text></View>}{settings.showTime&&<Text style={textStyle}>{time}</Text>}</View></View>;
}

/** 直接衔接时保留边界失败反馈和重试入口，不在图片之间插入占位项。 */
function ChapterLoadRetry({previous,next,retryPrevious,retryNext}:{
  previous:string;next:string;retryPrevious:()=>void;retryNext:()=>void;
}){
  return <>
    {previous.includes('失败')&&<Pressable accessibilityRole="button" onPress={retryPrevious}
      style={{position:'absolute',alignSelf:'center',top:'20%',backgroundColor:'#333',borderRadius:16,padding:12}}>
      <Text style={{color:'#fff'}}>{previous}</Text>
    </Pressable>}
    {next.includes('失败')&&<Pressable accessibilityRole="button" onPress={retryNext}
      style={{position:'absolute',alignSelf:'center',bottom:'20%',backgroundColor:'#333',borderRadius:16,padding:12}}>
      <Text style={{color:'#fff'}}>{next}</Text>
    </Pressable>}
  </>;
}
function ReaderPages({showCards,snapshot,chapterIndex,catalog,comicId,images,readyImages,notchAdaptation,keepStatusBar,noLoadingSpinner,streamSeed,onStream,prefetchStatus,initialPage,onPage,onOpenImage,loadNext,footer,tapMode,tapInColumn,onToggleMenu,onHideMenu,offlineOnly,doublePage,leadingBlank,doubleTapMode,doubleTapMenuEnabled,menuVisible,autoRead,autoReadBlocked,autoInterval,autoDistance,autoSmooth,display,background,filterOpacity,onBoundary}: {showCards:boolean;snapshot:ReadSnapshot;chapterIndex:number;catalog:readonly OnlineChapter[];comicId:string;images:ReturnType<typeof createHtyfReadImageService>;readyImages:ReadyReaderImages<ReadPage>;notchAdaptation:boolean;keepStatusBar:boolean;noLoadingSpinner:boolean;streamSeed:StreamSeed|null;onStream:(position:StreamPosition)=>void;prefetchStatus:(index:number)=>ChapterPrefetchStatus;initialPage:number;onPage:(observation:StreamObservation,key:string,rolling:boolean)=>void;onOpenImage:(page:ReadPage,chapterId:string)=>void;loadNext:(index:number)=>Promise<StreamChapter|null>;footer:React.ReactElement;tapMode:TapPageTurnMode;tapInColumn:boolean;onToggleMenu:()=>void;onHideMenu:()=>void;offlineOnly:boolean;doublePage:boolean;leadingBlank:boolean;doubleTapMode:DoubleTapMode;doubleTapMenuEnabled:boolean;menuVisible:boolean;autoRead:boolean;autoReadBlocked:boolean;autoInterval:number;autoDistance:number;autoSmooth:boolean;display:DisplaySettings;background:string;filterOpacity:number;onBoundary:(direction:'previous'|'next',automatic?:boolean)=>void}) {
  const reportScrolling=useReaderActivity();
  const list=useRef<FlatList<StreamSlot>>(null);
  const window=useWindowDimensions(),safeInsets=useSafeAreaInsets();
  const rememberedTopInset=useRef(safeInsets.top),rememberedBottomInset=useRef(safeInsets.bottom);if(safeInsets.top>0)rememberedTopInset.current=safeInsets.top;if(safeInsets.bottom>0)rememberedBottomInset.current=safeInsets.bottom;
  const contentWidth=constrainedReaderWidth(window.width,display.sidePadding,display.paddingPercent);
  const [chapters,setChapters]=useState<StreamChapter[]>(()=>streamSeed?[...streamSeed.chapters]:[{index:chapterIndex,snapshot}]);
  const chaptersRef=useRef(chapters);chaptersRef.current=chapters;
  const slots=useMemo(()=>buildChapterStream(chapters,doublePage,leadingBlank,catalog,showCards),[chapters,doublePage,leadingBlank,catalog,showCards]);
  const slotsRef=useRef(slots);
  const [viewport]=useState(()=>new ColumnViewport(slots));
  const loading=useRef(false),exhausted=useRef(false),active=useRef(true);
  const previousLoading=useRef(false);
  const nextCommit=useRef(new ChapterCommitGate()).current,previousCommit=useRef(new ChapterCommitGate()).current;
  useEffect(()=>{const indices=chapters.map(chapter=>chapter.index);nextCommit.committed(indices);previousCommit.committed(indices);},[chapters,nextCommit,previousCommit]);
  const [loadStatus,setLoadStatus]=useState(''),[previousStatus,setPreviousStatus]=useState('');
  const previousStatusRef=useRef('');previousStatusRef.current=previousStatus.startsWith('上一章加载失败')?previousStatus:'';
  const loadNextRef=useRef(loadNext);loadNextRef.current=loadNext;
  const onPageRef=useRef(onPage);onPageRef.current=onPage;
  const onStreamRef=useRef(onStream);onStreamRef.current=onStream;
  const onHideMenuRef=useRef(onHideMenu);onHideMenuRef.current=onHideMenu;
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  const requestNext=useCallback((retry=false)=>{
    if(!active.current||loading.current||nextCommit.waiting||exhausted.current||(!retry&&loadStatusRef.current))return;
    const previous=chaptersRef.current.at(-1);if(!previous)return;
    loading.current=true;setLoadStatus('加载下一章…');
    void loadNextRef.current(previous.index+1).then(next=>{
      if(!active.current)return;
      if(!next){exhausted.current=true;setLoadStatus('');return;}
      if(chaptersRef.current.at(-1)?.index!==previous.index)return;nextCommit.waitFor(next.index);
      setChapters(old=>old.at(-1)?.index===previous.index?[...old,next]:old);loadStatusRef.current='';setLoadStatus('');
    }).catch(error=>{if(active.current){const text=`下一章加载失败：${message(error)}，点击重试`;loadStatusRef.current=text;setLoadStatus(text);}}).finally(()=>{loading.current=false;});
  },[]);
  const loadStatusRef=useRef('');loadStatusRef.current=loadStatus.startsWith('下一章加载失败')?loadStatus:'';
  const requestPrevious=useCallback((retry=false)=>{
    if(!active.current||previousLoading.current||previousCommit.waiting||viewport.settling||pending.current||(!retry&&previousStatusRef.current))return;
    const first=chaptersRef.current[0];if(!first||first.index<=0)return;
    previousLoading.current=true;setPreviousStatus('加载上一章…');
    void loadNextRef.current(first.index-1).then(previous=>{
      if(!active.current)return;
      if(!previous){previousStatusRef.current='上一章加载失败：章节不可用，点击重试';setPreviousStatus(previousStatusRef.current);return;}
      if(chaptersRef.current[0]?.index!==first.index)return;previousCommit.waitFor(previous.index);
      viewport.beginPrepend(previous.index);
      pullStart.current=null;
      setPullHint('');
      setChapters(old=>old[0]?.index===first.index?[previous,...old]:old);previousStatusRef.current='';setPreviousStatus('');
    }).catch(error=>{if(active.current){const text=`上一章加载失败：${message(error)}，点击重试`;previousStatusRef.current=text;setPreviousStatus(text);}}).finally(()=>{previousLoading.current=false;});
  },[]);
  const offset=useRef(0),viewportHeight=useRef(0),contentHeight=useRef(0);
  const userScrolling=useRef(false),zoomLocked=useRef(false),zoomControls=useRef<ReaderZoomControls>(null),scrollTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const pullStart=useRef<ChapterPullTracker|null>(null);
  const [pullHint,setPullHint]=useState('');
  const refreshPullHint=()=>{const feedback=pullStart.current?.feedback(window.height);const available=feedback&&(feedback.direction==='previous'?(chaptersRef.current[0]?.index??0)>0:(chaptersRef.current.at(-1)?.index??-1)+1<catalog.length);const value=available?`${feedback.direction}:${feedback.armed?'armed':'drag'}`:'';setPullHint(previous=>previous===value?previous:value);};
  const onZoomLock=useCallback((locked:boolean)=>{zoomLocked.current=locked;if(locked){pullStart.current=null;setPullHint('');}},[]);
  useEffect(()=>()=>{if(scrollTimer.current)clearTimeout(scrollTimer.current);},[]);
  useAutoRead(autoRead,autoInterval,delta=>{if(!canAdvanceAutoRead({restoring:pending.current||viewport.settling,userScrolling:userScrolling.current,zoomInteracting:zoomControls.current?.isInteracting()??false}))return;const max=Math.max(0,contentHeight.current-viewportHeight.current);if(viewportHeight.current>0&&contentHeight.current>0&&offset.current>=max-1){requestNext();return;}const next=nextAutoColumnOffset(offset.current,viewportHeight.current,contentHeight.current,autoDistance,delta===undefined?1:delta/autoInterval,window.height);if(next>offset.current){offset.current=next;list.current?.scrollToOffset({offset:next,animated:delta===undefined&&!display.noAnimation});}},autoSmooth,!autoReadBlocked);
  const [target]=useState(()=>streamSeed?Math.max(0,slots.findIndex(slot=>chapterStreamSlotKey(slot)===streamSeed.targetKey)):initialChapterSlot(slots,chapterIndex,initialPage,doublePage,leadingBlank));
  const targetKey=useRef(slots[target]?chapterStreamSlotKey(slots[target]):'').current;
  const targetTop=useRef<number|null>(null);
  const RestoreCell=useMemo(()=>function RestoreCell({cellKey,children,onLayout,style,onFocusCapture}:React.ComponentProps<NonNullable<FlatListProps<StreamSlot>['CellRendererComponent']>>){return <View style={style} onFocusCapture={onFocusCapture} onLayout={event=>{if(cellKey===targetKey)targetTop.current=event.nativeEvent.layout.y;onLayout?.(event);}}>{children}</View>;},[targetKey]);
  const streamKey=useRef(targetKey);
  useEffect(()=>{onStreamRef.current({chapters,currentKey:streamKey.current});},[chapters]);
  const pending=useRef(target>0),attempts=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null),verifyTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const confirmedOnce=useRef(false);
  const resolveVisibleBoundaries=useCallback((visible:readonly {index:number;item:StreamSlot}[])=>{const actions=columnVisibleBoundaries(visible,slotsRef.current);if(actions.previous)requestPrevious();if(actions.next)requestNext();},[requestPrevious,requestNext]);
  const restore=useCallback(function retryRestore(){
    if(!pending.current)return;
    // 根安全区已处理状态栏高度，对齐源端额外保留的 5 点呼吸间距。
    const leadingOffset=5;
    if(!columnRestoreAttempt(()=>list.current?.scrollToIndex({index:target,animated:false,viewPosition:0,viewOffset:leadingOffset}),()=>attempts.current))return;
    const priorFailures=attempts.current;
    if(verifyTimer.current)clearTimeout(verifyTimer.current);
    verifyTimer.current=setTimeout(()=>{
      verifyTimer.current=null;if(!pending.current)return;
      if(attempts.current===priorFailures&&columnRestoreReached({targetKey,visibleKeys:viewport.cells.map(item=>chapterStreamSlotKey(item.item)),offset:offset.current,viewport:viewportHeight.current,content:contentHeight.current,leadingOffset,targetTop:targetTop.current})){
        if(!confirmedOnce.current){confirmedOnce.current=true;retryRestore();return;}
        const page=viewport.takePage();
        if(page){const {key,item:slot}=page;pending.current=false;streamKey.current=key;onStreamRef.current({chapters:chaptersRef.current,currentKey:key});onPageRef.current(observeStreamSlot(slot,doublePage,leadingBlank),key,false);resolveVisibleBoundaries(viewport.cells);return;}
      }
      confirmedOnce.current=false;retryRestore();
    },260);
  },[target,targetKey,doublePage,leadingBlank,resolveVisibleBoundaries,viewport]);
  useEffect(()=>{timer.current=setTimeout(restore,100);return()=>{if(timer.current)clearTimeout(timer.current);if(verifyTimer.current)clearTimeout(verifyTimer.current);};},[restore]);
  // 源端将部分露出的槽位也计入可见列表，再从中取中间项。
  const viewability=useRef(columnViewabilityConfig).current;
  const publishVisible=useCallback(()=>{
    if(!active.current||pending.current||viewport.settling)return;
    if(userScrolling.current)onHideMenuRef.current();
    const page=viewport.takePage();
    if(page){
      streamKey.current=page.key;
      onStreamRef.current({chapters:chaptersRef.current,currentKey:page.key});
      onPageRef.current(observeStreamSlot(page.item,doublePage,leadingBlank),page.key,userScrolling.current);
    }
    resolveVisibleBoundaries(viewport.cells);
  },[viewport,doublePage,leadingBlank,resolveVisibleBoundaries]);
  useLayoutEffect(()=>{
    slotsRef.current=slots;
    viewport.commit(slots);
    if(!viewport.settling||!viewport.prependCommitted)return;
    const frame=requestAnimationFrame(()=>{
      if(viewport.finishPrepend())publishVisible();
    });
    return()=>cancelAnimationFrame(frame);
  },[slots,viewport,publishVisible]);
  const onViewable=useCallback(({viewableItems}:{viewableItems:Array<{index?:number|null;item:StreamSlot}>})=>{
    if(active.current&&viewport.observe(visibleChapterSlots(viewableItems)))publishVisible();
  },[viewport,publishVisible]);
  return <ReaderZoom controlsRef={zoomControls} filterOpacity={filterOpacity} onLockChange={onZoomLock} doubleTapMode={doubleTapMode} onDoubleMenu={onToggleMenu}>{(locked,resetZoom,dispatchTap,cancelTap)=><View style={styles.flex}><FlatList onTouchStart={event=>{const touches=event.nativeEvent.touches;if(touches.length!==1||zoomLocked.current||pending.current){pullStart.current=null;setPullHint('');return;}if(viewportHeight.current<=0||contentHeight.current<=0){pullStart.current=null;return;}pullStart.current=new ChapterPullTracker(touches[0].pageY,offset.current,Math.max(0,contentHeight.current-viewportHeight.current));}} onTouchMove={event=>{const touches=event.nativeEvent.touches;if(touches.length!==1){pullStart.current=null;setPullHint('');return;}pullStart.current?.observe(touches[0].pageY,offset.current,Math.max(0,contentHeight.current-viewportHeight.current));refreshPullHint();}} onTouchCancel={()=>{pullStart.current=null;setPullHint('');}} onTouchEnd={event=>{const start=pullStart.current;pullStart.current=null;setPullHint('');if(!start||zoomLocked.current||pending.current||event.nativeEvent.touches.length)return;const end=event.nativeEvent.changedTouches[0];if(!end)return;start.observe(end.pageY,offset.current,Math.max(0,contentHeight.current-viewportHeight.current));const direction=start.direction(window.height);if(direction==='previous')requestPrevious(true);else if(direction==='next')requestNext(true);}} onScrollBeginDrag={()=>{reportScrolling(true);cancelTap();if(pending.current){pending.current=false;if(timer.current)clearTimeout(timer.current);if(verifyTimer.current)clearTimeout(verifyTimer.current);}userScrolling.current=true;if(scrollTimer.current)clearTimeout(scrollTimer.current);}} onScrollEndDrag={()=>{reportScrolling(false);scrollTimer.current=setTimeout(()=>{userScrolling.current=false;},350);}} onMomentumScrollBegin={()=>{reportScrolling(true);if(scrollTimer.current)clearTimeout(scrollTimer.current);userScrolling.current=true;}} onMomentumScrollEnd={()=>{reportScrolling(false);userScrolling.current=false;}} scrollEnabled={!locked} ref={list} data={slots} CellRendererComponent={RestoreCell} contentContainerStyle={{paddingTop:readerTopPadding(notchAdaptation,menuVisible,keepStatusBar,rememberedTopInset.current),paddingBottom:readerBottomPadding(menuVisible,rememberedBottomInset.current)}} removeClippedSubviews={false} maintainVisibleContentPosition={columnAnchorConfig} keyExtractor={chapterStreamSlotKey} initialNumToRender={3} windowSize={5}
    renderItem={({item})=>item.kind==='boundary'?<Pressable accessibilityRole="button" disabled={['loading','ready'].includes(chapterBoundaryStatus(item.direction,item.direction==='previous'?previousStatus:loadStatus,prefetchStatus(item.nextIndex)))} onPress={()=>item.direction==='previous'?requestPrevious(true):requestNext(true)} style={{paddingVertical:18,alignItems:'center'}}><ReaderTransition slot={item} background={background} column shortEdge={Math.min(contentWidth,window.height)} status={chapterBoundaryStatus(item.direction,item.direction==='previous'?previousStatus:loadStatus,prefetchStatus(item.nextIndex))}/></Pressable>:item.kind==='transition'?<Pressable onPress={event=>{const {pageX:x,pageY:y}=event.nativeEvent;dispatchTap({x,y},()=>{const action=resolveTapAction({x,y,width:window.width,height:window.height,webtoon:true,tapPageTurnInWebtoon:tapInColumn,mode:tapMode});if(action==='menu'){if(shouldToggleReaderMenu(doubleTapMenuEnabled,menuVisible))onToggleMenu();}else {resetZoom();const next=columnTapOffset(offset.current,viewportHeight.current,contentHeight.current,window.height,action);if(next!==offset.current)onHideMenuRef.current();list.current?.scrollToOffset({offset:next,animated:!display.noAnimation});}});}} style={{paddingVertical:18,alignItems:'center'}}><ReaderTransition slot={item} background={background} column shortEdge={Math.min(contentWidth,window.height)}/></Pressable>:<ReaderItemPressable onPress={event=>{const {pageX:x,pageY:y}=event.nativeEvent;dispatchTap({x,y},()=>{const action=resolveTapAction({x,y,width:window.width,height:window.height,webtoon:true,tapPageTurnInWebtoon:tapInColumn,mode:tapMode});if(action==='menu'){if(shouldToggleReaderMenu(doubleTapMenuEnabled,menuVisible))onToggleMenu();}else {resetZoom();const next=columnTapOffset(offset.current,viewportHeight.current,contentHeight.current,window.height,action);if(next!==offset.current)onHideMenuRef.current();list.current?.scrollToOffset({offset:next,animated:!display.noAnimation});}});}} onLongPressStart={cancelTap} onMeasuredLongPress={(x,left,width)=>{const page=longPressPageInWindow(item.pages,x,left,width,contentWidth/window.width);if(page)onOpenImage(page,item.chapter.snapshot.epId);}} style={{alignItems:'center'}}><View style={{width:contentWidth,flexDirection:'row',alignItems:'flex-start'}}>{item.pages.map((page,index)=><View key={index} style={{width:contentWidth/item.pages.length}}>{page&&<ReaderImage page={page} readyImages={readyImages} noLoadingSpinner={noLoadingSpinner} displayNumber={item.chapter.snapshot.docs.indexOf(page)+1} comicId={comicId} chapterId={item.chapter.snapshot.epId} images={images} imageWidth={contentWidth/item.pages.length} background={background} offlineOnly={offlineOnly}/>}</View>)}</View></ReaderItemPressable>}
    viewabilityConfig={viewability} onViewableItemsChanged={onViewable}
    onLayout={event=>{viewportHeight.current=event.nativeEvent.layout.height;}} onContentSizeChange={(_,height)=>{contentHeight.current=height;}} onScroll={event=>{offset.current=event.nativeEvent.contentOffset.y;if(pullStart.current){pullStart.current.scroll(offset.current,Math.max(0,contentHeight.current-viewportHeight.current));refreshPullHint();}if(!viewport.settling&&userScrolling.current&&offset.current<=4&&viewport.cells[0]?.index===0)requestPrevious();}} scrollEventThrottle={16}
    onScrollToIndexFailed={failure=>{if(!pending.current)return;if(verifyTimer.current)clearTimeout(verifyTimer.current);confirmedOnce.current=false;const probe=columnRestoreProbe(failure.index,failure.averageItemLength,viewportHeight.current,++attempts.current);list.current?.scrollToOffset({offset:probe.offset,animated:false});if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(restore,probe.delay);}}
    ListEmptyComponent={<Text style={styles.readerText}>暂无图片</Text>}/>{!showCards&&<ChapterLoadRetry previous={previousStatus} next={loadStatus} retryPrevious={()=>requestPrevious(true)} retryNext={()=>requestNext(true)}/>}{menuVisible&&footer}{!!pullHint&&<View pointerEvents="none" accessibilityRole="text" style={{position:'absolute',left:0,right:0,...(pullHint.startsWith('previous')?{top:4}:{bottom:4}),alignItems:'center'}}><View style={{paddingHorizontal:16,paddingVertical:8,borderRadius:18,backgroundColor:background!=='#ffffff'?'rgba(0,0,0,0.72)':'rgba(255,255,255,0.9)'}}><Text style={{color:background!=='#ffffff'?'#fff':'#222'}}>{pullHint==='previous:armed'?'松手跳转到上一章':pullHint==='previous:drag'?'继续下拉到上一章':pullHint==='next:armed'?'松手跳转到下一章':'继续上拉到下一章'}</Text></View></View>}</View>}</ReaderZoom>;
}

function HorizontalReader({showCards,snapshot,chapterIndex,catalog,loadNext,comicId,images,readyImages,noScrollBounce,noLoadingSpinner,streamSeed,onStream,prefetchStatus,initialPage,onOpenImage,mode,doublePage,leadingBlank,doublePageSeamless,onPage,tapMode,onToggleMenu,onHideMenu,offlineOnly,doubleTapMode,doubleTapMenuEnabled,menuVisible,autoRead,autoReadBlocked,autoInterval,display,background,filterOpacity,onBoundary}: {showCards:boolean;snapshot:ReadSnapshot;chapterIndex:number;catalog:readonly OnlineChapter[];loadNext:(index:number)=>Promise<StreamChapter|null>;comicId:string;images:ReturnType<typeof createHtyfReadImageService>;readyImages:ReadyReaderImages<ReadPage>;noScrollBounce:boolean;noLoadingSpinner:boolean;streamSeed:StreamSeed|null;onStream:(position:StreamPosition)=>void;prefetchStatus:(index:number)=>ChapterPrefetchStatus;initialPage:number;mode:'ltr'|'rtl';doublePage:boolean;leadingBlank:boolean;doublePageSeamless:boolean;onPage:(observation:StreamObservation,key:string,rolling:boolean)=>void;onOpenImage:(page:ReadPage,chapterId:string)=>void;tapMode:TapPageTurnMode;onToggleMenu:()=>void;onHideMenu:()=>void;offlineOnly:boolean;doubleTapMode:DoubleTapMode;doubleTapMenuEnabled:boolean;menuVisible:boolean;autoRead:boolean;autoReadBlocked:boolean;autoInterval:number;display:DisplaySettings;background:string;filterOpacity:number;onBoundary:(direction:'previous'|'next',automatic?:boolean)=>void}) {
  const reportScrolling=useReaderActivity();
  const [size,setSize]=useState({width:0,height:0});
  const window=useWindowDimensions();
  const list=useRef<FlatList<StreamSlot>>(null);
  const [chapters,setChapters]=useState<StreamChapter[]>(()=>streamSeed?[...streamSeed.chapters]:[{index:chapterIndex,snapshot}]);
  const chaptersRef=useRef(chapters);chaptersRef.current=chapters;
  const slots=useMemo(()=>buildChapterStream(chapters,doublePage,leadingBlank,catalog,showCards),[chapters,doublePage,leadingBlank,catalog,showCards]);
  const slotsRef=useRef(slots);slotsRef.current=slots;
  const initial=useRef(streamSeed?Math.max(0,slots.findIndex(slot=>chapterStreamSlotKey(slot)===streamSeed.targetKey)):initialChapterSlot(slots,chapterIndex,initialPage,doublePage,leadingBlank)).current;
  const restoring=useRef(initial>0),currentSlot=useRef(initial);
  const currentKey=useRef(slots[initial]?chapterStreamSlotKey(slots[initial]):'');
  const [visibleKey,setVisibleKey]=useState(currentKey.current);
  useEffect(()=>{onStreamRef.current({chapters,currentKey:currentKey.current});},[chapters]);
  const reanchor=useRef<string|null>(null);
  const loading=useRef(false),exhausted=useRef(false),active=useRef(true);
  const [loadStatus,setLoadStatus]=useState('');
  const [previousStatus,setPreviousStatus]=useState('');
  const previousLoading=useRef(false),previousFailure=useRef(false);
  const nextCommit=useRef(new ChapterCommitGate()).current,previousCommit=useRef(new ChapterCommitGate()).current;
  useEffect(()=>{const indices=chapters.map(chapter=>chapter.index);nextCommit.committed(indices);previousCommit.committed(indices);},[chapters,nextCommit,previousCommit]);
  const failure=useRef(false),loadNextRef=useRef(loadNext);loadNextRef.current=loadNext;
  const onPageRef=useRef(onPage);onPageRef.current=onPage;
  const onStreamRef=useRef(onStream);onStreamRef.current=onStream;
  const onHideMenuRef=useRef(onHideMenu);onHideMenuRef.current=onHideMenu;
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  const requestNext=useCallback((retry=false)=>{
    if(!active.current||loading.current||nextCommit.waiting||exhausted.current||(failure.current&&!retry))return;
    const last=chaptersRef.current.at(-1);if(!last)return;
    loading.current=true;failure.current=false;setLoadStatus('加载下一章…');
    void loadNextRef.current(last.index+1).then(next=>{
      if(!active.current)return;
      if(!next){exhausted.current=true;setLoadStatus('');return;}
      if(chaptersRef.current.at(-1)?.index!==last.index)return;nextCommit.waitFor(next.index);
      setChapters(old=>old.at(-1)?.index===last.index?[...old,next]:old);setLoadStatus('');
    }).catch(error=>{if(active.current){failure.current=true;setLoadStatus(`下一章加载失败：${message(error)}，点击重试`);}}).finally(()=>{loading.current=false;});
  },[]);
  const requestPrevious=useCallback((retry=false)=>{
    if(!active.current||previousLoading.current||previousCommit.waiting||restoring.current||reanchor.current||(previousFailure.current&&!retry))return;
    const first=chaptersRef.current[0];if(!first||first.index<=0)return;
    previousLoading.current=true;previousFailure.current=false;setPreviousStatus('加载上一章…');
    void loadNextRef.current(first.index-1).then(previous=>{
      if(!active.current)return;
      if(!previous){previousFailure.current=true;setPreviousStatus('上一章加载失败：章节不可用，点击重试');return;}
      if(chaptersRef.current[0]?.index!==first.index)return;previousCommit.waitFor(previous.index);
      reanchor.current=currentKey.current;
      setChapters(old=>old[0]?.index===first.index?[previous,...old]:old);setPreviousStatus('');
    }).catch(error=>{if(active.current){previousFailure.current=true;setPreviousStatus(`上一章加载失败：${message(error)}，点击重试`);}}).finally(()=>{previousLoading.current=false;});
  },[]);
  const userScrolling=useRef(false),zoomLocked=useRef(false),zoomControls=useRef<ReaderZoomControls>(null),scrollTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const onZoomLock=useCallback((locked:boolean)=>{zoomLocked.current=locked;},[]);
  useEffect(()=>()=>{if(scrollTimer.current)clearTimeout(scrollTimer.current);},[]);
  useAutoRead(autoRead,autoInterval,()=>{if(!slotsRef.current.length||!canAdvanceAutoRead({restoring:restoring.current,reanchoring:!!reanchor.current,userScrolling:userScrolling.current,zoomInteracting:zoomControls.current?.isInteracting()??false}))return;if(zoomLocked.current)zoomControls.current?.reset();if(currentSlot.current>=slotsRef.current.length-1){requestNext();return;}list.current?.scrollToIndex({index:nextAutoPage(currentSlot.current,slotsRef.current.length),animated:!display.noAnimation});},false,!autoReadBlocked);
  // 屏幕宽度改变后保持当前槽位；追加章节时不重定位。
  useEffect(()=>{if(!size.width||!slotsRef.current.length)return;const frame=requestAnimationFrame(()=>list.current?.scrollToIndex({index:Math.min(currentSlot.current,slotsRef.current.length-1),animated:false}));return()=>cancelAnimationFrame(frame);},[size.width]);
  // 横向列表插入前面的槽位后，用原槽位键恢复页面，避免把旧索引当成新的章节。
  useEffect(()=>{const key=reanchor.current;if(!key||!size.width)return;const index=slots.findIndex(item=>chapterStreamSlotKey(item)===key);if(index<0){reanchor.current=null;return;}currentSlot.current=index;let timeout:ReturnType<typeof setTimeout>|undefined;const frame=requestAnimationFrame(()=>{list.current?.scrollToIndex({index,animated:false});timeout=setTimeout(()=>{if(reanchor.current===key)reanchor.current=null;},250);});return()=>{cancelAnimationFrame(frame);if(timeout)clearTimeout(timeout);};},[slots,size.width]);
  const viewability=useRef({itemVisiblePercentThreshold:70}).current;
  const onViewable=useRef(({viewableItems}:{viewableItems:Array<{index?:number|null;item:StreamSlot}>})=>{
    if(!active.current)return;
    const visible=viewableItems[0];if(visible?.index==null||!visible.item)return;
    const key=chapterStreamSlotKey(visible.item);
    if(reanchor.current){if(key!==reanchor.current)return;reanchor.current=null;}
    if(restoring.current){if(visible.index!==initial)return;restoring.current=false;}
    const index=slotsRef.current.findIndex(slot=>chapterStreamSlotKey(slot)===key);if(index<0)return;
    if(key!==currentKey.current)onHideMenuRef.current();
    currentSlot.current=index;currentKey.current=key;setVisibleKey(key);onStreamRef.current({chapters:chaptersRef.current,currentKey:key});const slot=visible.item;
    onPageRef.current(observeStreamSlot(slot,doublePage,leadingBlank),chapterStreamSlotKey(slot),false);if(slot.kind==='boundary'){if(slot.direction==='previous')requestPrevious();else requestNext();}
    if(!showCards&&index===0)requestPrevious();
    if(index>=slotsRef.current.length-2)requestNext();
  }).current;
  return <View style={styles.flex} onLayout={event=>{const {width,height}=event.nativeEvent.layout;if(width>0&&height>0)setSize(old=>old.width===width&&old.height===height?old:{width,height});}}>
    {size.width>0&&size.height>0&&<ReaderZoom controlsRef={zoomControls} filterOpacity={filterOpacity} onLockChange={onZoomLock} doubleTapMode={doubleTapMode} onDoubleMenu={onToggleMenu}>{(locked,resetZoom,dispatchTap,cancelTap)=><FlatList onScrollBeginDrag={()=>{reportScrolling(true);cancelTap();userScrolling.current=true;if(scrollTimer.current)clearTimeout(scrollTimer.current);}} onScrollEndDrag={()=>{reportScrolling(false);scrollTimer.current=setTimeout(()=>{userScrolling.current=false;},350);}} onMomentumScrollBegin={()=>{reportScrolling(true);if(scrollTimer.current)clearTimeout(scrollTimer.current);userScrolling.current=true;}} onMomentumScrollEnd={()=>{reportScrolling(false);userScrolling.current=false;}} scrollEnabled={!locked} ref={list} data={slots} horizontal inverted={mode==='rtl'} bounces={!noScrollBounce} overScrollMode={noScrollBounce?'never':'auto'} pagingEnabled extraData={visibleKey} initialScrollIndex={slots.length?initial:undefined} getItemLayout={(_,index)=>({length:size.width,offset:size.width*index,index})} keyExtractor={chapterStreamSlotKey} viewabilityConfig={viewability} onViewableItemsChanged={onViewable}
      renderItem={({item})=>{const ordered=item.kind==='page'?(mode==='rtl'&&doublePage?[...item.pages].reverse():item.pages):[];return <ReaderItemPressable disabled={item.kind==='boundary'&&['loading','ready'].includes(chapterBoundaryStatus(item.direction,item.direction==='previous'?previousStatus:loadStatus,prefetchStatus(item.nextIndex)))} onPress={event=>{if(item.kind==='boundary'){if(item.direction==='previous')requestPrevious(true);else requestNext(true);return;}const {pageX:x,pageY:y}=event.nativeEvent;dispatchTap({x,y},()=>{if(reanchor.current)return;const action=resolveTapAction({x,y,width:window.width,height:window.height,webtoon:false,tapPageTurnInWebtoon:false,mode:tapMode});if(action==='menu'){if(shouldToggleReaderMenu(doubleTapMenuEnabled,menuVisible))onToggleMenu();}else if(slotsRef.current.length){resetZoom();const raw=currentSlot.current+(action==='next'?1:-1);if(raw<0){if(chaptersRef.current[0]?.index>0)requestPrevious(true);else onBoundary('previous');}else if(raw>=slotsRef.current.length)requestNext(true);else list.current?.scrollToIndex({index:raw,animated:!display.noAnimation});}});}} onLongPressStart={cancelTap} onMeasuredLongPress={(x,left,width)=>{if(item.kind!=='page'||size.width<=0)return;const content=constrainedReaderWidth(size.width,display.sidePadding,display.paddingPercent);const page=longPressPageInWindow(ordered,x,left,width,content/size.width);if(page)onOpenImage(page,item.chapter.snapshot.epId);}} style={{width:size.width,height:size.height,flexDirection:'row',justifyContent:'center',alignItems:'center'}}>{item.kind==='transition'||item.kind==='boundary'?<ReaderTransition slot={item} background={background} column={false} shortEdge={Math.min(window.width,window.height)} status={item.kind==='boundary'?chapterBoundaryStatus(item.direction,item.direction==='previous'?previousStatus:loadStatus,prefetchStatus(item.nextIndex)):'ready'}/>:ordered.map((page,index)=>{const width=constrainedReaderWidth(size.width,display.sidePadding,display.paddingPercent)/ordered.length;return <View key={index} style={{width,height:size.height}}>{page&&<ReaderImage page={page} readyImages={readyImages} noLoadingSpinner={noLoadingSpinner} displayNumber={item.chapter.snapshot.docs.indexOf(page)+1} comicId={comicId} chapterId={item.chapter.snapshot.epId} images={images} viewport={{width,height:size.height}} background={background} offlineOnly={offlineOnly} einkActive={display.einkOptimization&&visibleKey===chapterStreamSlotKey(item)} einkDelayMs={display.einkDelayMs} seamSide={doublePage&&doublePageSeamless?(index===0?'right':'left'):undefined}/>}</View>;})}</ReaderItemPressable>;}}/>}</ReaderZoom>}
    {!showCards&&<ChapterLoadRetry previous={previousStatus} next={loadStatus} retryPrevious={()=>requestPrevious(true)} retryNext={()=>requestNext(true)}/>}
  </View>;
}
function ChapterPicker({reversed,onReverse,chapters,current,onSelect,onClose,dark=false,bottomInset=0,leftInset=0,rightInset=0}:{reversed:boolean;onReverse:(value:boolean)=>void;chapters:OnlineChapter[];current:number;onSelect:(index:number)=>void;onClose:()=>void;dark?:boolean;bottomInset?:number;leftInset?:number;rightInset?:number}) {
  const palette=dark?readerSettingsPalettes.dark:readerSettingsPalettes.light;
  const {sheet,close,onClosed}=useSheetDismiss(onClose);
  const [containerHeight,setContainerHeight]=useState(0),[headerHeight,setHeaderHeight]=useState(0),[footerHeight,setFooterHeight]=useState(0);
  const contentMaxHeight=containerHeight>0?Math.max(0,containerHeight*0.7-28):undefined;
  const listHeight=chapterPickerListHeight(containerHeight,headerHeight,footerHeight);
  const list=useRef<BottomSheetFlatListMethods>(null);
  const rows=useMemo(()=>chapterPickerRows(chapters,reversed),[chapters,reversed]);
  const target=chapterPickerCurrentRow(rows,current),started=useRef(false),attempts=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null),cancelled=useRef(false),offset=useRef(0),viewport=useRef(0);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  const reveal=()=>{if(target>=0&&!cancelled.current)list.current?.scrollToIndex({index:target,animated:false,viewPosition:.5});};

  return <InTreeOverlay fullScreen onRequestClose={close}><View style={{flex:1}} onLayout={event=>setContainerHeight(event.nativeEvent.layout.height)}><BottomSheet ref={sheet} backdropComponent={props=><SheetBackdrop {...props} label="关闭章节目录"/>} accessible={false} index={0} snapPoints={['70%']} enableDynamicSizing={false} enableContentPanningGesture={false} enablePanDownToClose onClose={onClosed} backgroundStyle={{backgroundColor:palette.surface,borderRadius:24}} handleIndicatorStyle={{backgroundColor:palette.handle,width:40}}><View style={{flex:1,minHeight:0,maxHeight:contentMaxHeight}}><View style={{paddingLeft:leftInset,paddingRight:rightInset}} onLayout={event=>setHeaderHeight(event.nativeEvent.layout.height)}><Header title="章节目录" back={()=>close()} dark={dark}/>
 <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:18,paddingBottom:6}}>
 <Text style={{color:palette.secondary,flex:1}}>{chapters.length} 话</Text>
 {chapters.length>1&&[false,true].map(next=><Pressable key={String(next)} accessibilityRole="tab" accessibilityState={{selected:next===reversed}} onPress={()=>{
 if(next===reversed)return;
 if(timer.current)clearTimeout(timer.current);
 started.current=false;attempts.current=0;cancelled.current=false;offset.current=0;onReverse(next);
 }} style={{borderRadius:14,minHeight:44,minWidth:64,alignItems:'center',justifyContent:'center',backgroundColor:next===reversed?palette.selected:'transparent'}}><Text style={{color:next===reversed?palette.accentText:palette.secondary}}>{next?'倒序':'正序'}</Text></Pressable>)}
 </View></View><BottomSheetFlatList<ChapterPickerRow> key={String(reversed)} ref={list} style={listHeight===undefined?{flex:1,minHeight:0}:{height:listHeight,maxHeight:listHeight,flexShrink:1,minHeight:0}} showsVerticalScrollIndicator persistentScrollbar contentContainerStyle={{paddingLeft:leftInset,paddingRight:rightInset}} data={rows} keyExtractor={item=>item.key} onLayout={event=>{viewport.current=event.nativeEvent.layout.height;if(!started.current){started.current=true;reveal();}}} onScrollBeginDrag={()=>{cancelled.current=true;if(timer.current)clearTimeout(timer.current);}} onScrollToIndexFailed={info=>{if(cancelled.current||++attempts.current>10)return;const next=nextPickerProbeOffset(offset.current,info.highestMeasuredFrameIndex,info.index,info.averageItemLength,viewport.current);offset.current=next;list.current?.scrollToOffset({offset:next,animated:false});timer.current=setTimeout(reveal,200);}}
    renderItem={({item})=>item.kind==='group'?<View style={styles.chapterGroup}><Text numberOfLines={1} style={[styles.chapterGroupText,dark&&{color:palette.accent}]}>{item.title||'未分组'}</Text></View>:<Pressable accessibilityRole="button" accessibilityState={{selected:item.chapterIndex===current}} style={[styles.chapterRow,item.chapterIndex===current&&styles.chapterRowSelected,item.chapterIndex===current&&dark&&{backgroundColor:palette.selected}]} onPress={()=>close(()=>onSelect(item.chapterIndex))}><Text style={[styles.itemTitle,dark&&{color:palette.text},item.chapterIndex===current&&styles.currentChapter,item.chapterIndex===current&&dark&&{color:palette.accentText}]}>{item.chapter.name}</Text>{item.chapterIndex===current&&<Text style={[styles.currentChapter,dark&&{color:palette.accentText}]}>✓</Text>}</Pressable>} />
    <View onLayout={event=>setFooterHeight(event.nativeEvent.layout.height)} style={{alignItems:'flex-end',paddingLeft:leftInset+16,paddingRight:rightInset+16,paddingTop:8,paddingBottom:Math.max(8,bottomInset+8),backgroundColor:palette.surface,borderTopWidth:1,borderTopColor:palette.border}}><Button label="取消" onPress={()=>close()}/></View></View></BottomSheet></View></InTreeOverlay>;
}

function ReaderPageSlider({count,totalPages,slot,onJump,onPreview,inverted,doublePage,leadingBlank,hidden,dark=false,english=false}:{count:number;totalPages:number;slot:number;onJump:(slot:number)=>void;onPreview:(page:number|null)=>void;inverted:boolean;doublePage:boolean;leadingBlank:boolean;hidden:boolean;dark?:boolean;english?:boolean}) {
  const c=useCalm(dark);
  const [value,setValue]=useState(slot),dragging=useRef(false);
  const callbacks=useRef({onJump,onPreview,doublePage,leadingBlank,totalPages});callbacks.current={onJump,onPreview,doublePage,leadingBlank,totalPages};
  const interaction=useRef(new PageSliderInteraction(slot,{jump:next=>callbacks.current.onJump(next),preview:next=>callbacks.current.onPreview(next===null?null:Math.min(callbacks.current.totalPages,storedPageForSlot(next,callbacks.current.doublePage,callbacks.current.leadingBlank)-1)),haptic:()=>{try{jssdk.triggerHaptic('selection');}catch{/* 触觉能力不可用时不影响跳页。 */}}})).current;
  useEffect(()=>()=>interaction.cancel(),[interaction]);
  useEffect(()=>{if(hidden){dragging.current=false;interaction.cancel();}},[hidden,interaction]);
  useEffect(()=>{if(!dragging.current){setValue(slot);interaction.sync(slot);}},[slot,interaction]);
  return <View style={styles.pageControl}><Text style={[styles.readerText,{color:c.text}]}>{count?Math.min(totalPages,storedPageForSlot(value,doublePage,leadingBlank)-1):0} / {totalPages}</Text>{hidden?<View style={styles.pageSlider}/>:<Slider style={styles.pageSlider} minimumTrackTintColor={c.accent} maximumTrackTintColor={c.hint+'55'} thumbTintColor={c.accent} minimumValue={0} maximumValue={Math.max(1,count-1)} step={1} value={value} disabled={count<=1} inverted={inverted} tapToSeek onSlidingStart={()=>{dragging.current=true;interaction.start(slot);}} onValueChange={next=>{setValue(next);interaction.change(Math.round(next));}} onSlidingComplete={next=>{dragging.current=false;setValue(next);interaction.finish(Math.round(next));}} accessibilityLabel={english?'Reading progress':'阅读进度'} />}</View>;
}

function AutoReadOption({label,value,min,max,step,onChange,hidden=false,disabled=false}:{label:string;value:number;min:number;max:number;step:number;onChange:(value:number)=>void;hidden?:boolean;disabled?:boolean}) {
  const [display,setDisplay]=useState(value);useEffect(()=>setDisplay(value),[value]);
  const palette=useReaderSettingsPalette();
  return <View style={styles.autoOption}><Text style={{color:palette.text,fontSize:14}}>{label} {display}</Text>{hidden?<View style={styles.pageSlider}/>:<Slider style={styles.pageSlider} minimumValue={min} maximumValue={max} step={step} value={value} disabled={disabled} onValueChange={next=>{setDisplay(next);onChange(next);}} accessibilityLabel={label}/>}</View>;
}

type RootStackParams={ComicEdit:{source:string;comicId:string};BackupSettings:undefined;StorageSettings:undefined;CacheSettings:undefined;EinkSettings:undefined;DetailSettings:undefined;About:undefined;Changelog:undefined;GlobalSettings:undefined;AppearanceSettings:undefined;ThemeColor:undefined;FontSettings:undefined;ContentNetworkSettings:undefined;AppBehaviorSettings:undefined;DiscoverFunction:{id:number};DiscoverList:undefined;StandalonePluginSettings:{id:string};PluginDetail:{id:string;owner:string};BookshelfSettings:undefined;SyncSettings:undefined;SyncConfig:undefined;DownloadTasks:undefined;Main:undefined;Detail:undefined;Reader:undefined;DiscoverWeb:{title:string;url:string};Comments:{source:string;comicId:string;title:string};ImagePreview:{uri:string};PluginWebLogin:{sessionId:number;title:string};PluginManager:undefined;PluginCloud:undefined;PluginSettings:undefined;PluginLogin:{sessionId:number}|undefined;Follows:undefined;Bookmarks:undefined;Aggregate:undefined;AggregateResult:undefined;SearchFlow:{id:number};DetailList:{id:number}};
const RootStack=createStackNavigator<RootStackParams>();
const globalReaderSettingsBridge=new ReaderSettingsBridge();
const readerRouteBridge=new ReaderRouteBridge();
const readerNavigation=new ReaderNavigation();
const detailRouteBridge=new ReaderRouteBridge();
const detailNavigation=new DetailNavigation();
const detailListRouteBridge=new DetailListRouteBridge();
const detailListNavigation=new DetailListNavigation();
const discoverFunctionBridge=new DiscoverFunctionRouteBridge();
const discoverListBridge=new ReaderRouteBridge();
const pluginManagerBridge=new ReaderRouteBridge();
const pluginCloudBridge=new ReaderRouteBridge();
const pluginSettingsBridge=new ReaderRouteBridge();
const pluginLoginBridge=new ReaderRouteBridge();
const followsBridge=new ReaderRouteBridge();
const bookmarksBridge=new ReaderRouteBridge();
const aggregateBridge=new ReaderRouteBridge();
const aggregateResultBridge=new ReaderRouteBridge();
const searchFlowBridge=new ReaderRouteBridge();
const searchFlowNavigation=new SearchFlowNavigation();

function useSettingsRestoreRevision(){
  const [revision,setRevision]=useState(0);
  useEffect(()=>subscribeSettingsRestore(()=>setRevision(v=>v+1)),[]);
  return revision;
}
// Recreate the mounted reader and tab state once after a successful global restore.
function RestorableMain(){const revision=useSettingsRestoreRevision();return <App key={revision}/>;}
export function App() {
  const navigation=useNavigation<StackNavigationProp<RootStackParams>>();
  const mainTabBridge=useMemo(()=>new TabNavigationBridge(),[]),shelfTabBridge=useMemo(()=>new TabNavigationBridge(),[]);
  const [pendingTag,setPendingTag]=useState('');
  useEffect(()=>{
    const request=new AbortController();
    latestTag(request.signal).then(tag=>{
      if(!request.signal.aborted&&tag&&breezeStorage.getString(seenKey)!==tag)setPendingTag(tag);
    }).catch(()=>{/* 与原版静默检查一致，失败不打断首页，日志仍可手动刷新。 */});
    return()=>request.abort();
  },[]);
  function openChangelog(){
    if(pendingTag)breezeStorage.set(seenKey,pendingTag);
    setPendingTag('');
    navigation.push('Changelog');
  }
  const mainFocused=useIsFocused();
  const topRoute=useNavigationState(state=>state.routes[state.index]?.name);
  const topRouteKey=useNavigationState(state=>state.routes[state.index]?.key);
  const searchFlowPresent=useNavigationState(state=>state.routes.some(route=>route.name==='SearchFlow'));
  const restoringSearchParent=useRef(false),searchFlowSequence=useRef(0),pendingSearchFlow=useRef<number|null>(null);
  const aggregateResultPresent=useNavigationState(state=>state.routes.some(route=>route.name==='AggregateResult'));
  const detailListRouteIdsJson=useNavigationState(state=>JSON.stringify(state.routes.filter(route=>route.name==='DetailList').map(route=>(route.params as {id:number}).id)));
  const detailListRouteIds=useMemo(()=>JSON.parse(detailListRouteIdsJson) as number[],[detailListRouteIdsJson]);
  const detailRouteCount=useNavigationState(state=>state.routes.filter(route=>route.name==='Detail').length);
  const isFocused=mainFocused||topRoute==='Detail'||topRoute==='Reader'||topRoute==='AggregateResult'||topRoute==='SearchFlow'||topRoute==='DiscoverList'||topRoute==='DiscoverFunction';
  const isOverlayOpen=useOverlayIsOpen(),confirmDialog=useConfirmDialog();
  const importingComic=useRef(false);
  const readerSafeInsets=useSafeAreaInsets();
  const [readerFontLoaded,setReaderFontLoaded]=useState(false);
  useEffect(()=>{let active=true;void loadReaderFont(readerFontName,require('./assets/Pacifico-Regular.ttf')).then(()=>{if(active)setReaderFontLoaded(true);}).catch(()=>{/* 字体不可用时保留系统字体。 */});return()=>{active=false;};},[]);
  const [source, setSource] = useState(()=>initialHomeSource(breezeStorage,pluginRegistry.list(),[],'',DEFAULT_SOURCE_ID));
  const [homeSourceId,setHomeSourceId]=useState(()=>initialHomeSource(breezeStorage,pluginRegistry.list(),[],'',DEFAULT_SOURCE_ID));
  const [sourceRevision,setSourceRevision]=useState(0);
  const [defaultSourceAttempt,setDefaultSourceAttempt]=useState(0);
  const [defaultSourceLoading,setDefaultSourceLoading]=useState(false);
  const [defaultSourceError,setDefaultSourceError]=useState('');
  const [installedPlugins,setInstalledPlugins]=useState<InstalledPlugin[]>(()=>pluginRegistry.list());
  const [pluginOrderOpen,setPluginOrderOpen]=useState(false);
  const [pluginUrl,setPluginUrl]=useState('');
  const [cloudMessage,setCloudMessage]=useState('');
  const [pluginSettings,setPluginSettings]=useState<PluginSettings|null>(null);
  const [pluginSettingMessage,setPluginSettingMessage]=useState('');
  const webLoginOpen=useRef(false);
  const pluginManagerOpen=useRef(false),pluginCloudOpen=useRef(false),pluginSettingsOpen=useRef(false),pluginLoginOpen=useRef(false);
  const loginOrigin=useRef<LoginOrigin>('other');
  const [runtime, setRuntime] = useState<Runtime | null>(null);
  const [runtimeSource,setRuntimeSource]=useState('');
  const [locale,setLocale]=useState(infoLocale);
  const [shownTabs,setShownTabs]=useState(()=>visibleTabs(breezeStorage));
  const [initialScreen]=useState<MainScreen>(()=>{
    const tab=startupTab(breezeStorage);
    return tab==='cloud'?'cloudFavorites':tab==='shelf'?readShelfHome(breezeStorage):tab;
  });
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [detailOrigin,setDetailOrigin]=useState<DetailOrigin>('search');
  const [historyEntries,setHistoryEntries]=useState<ReadHistory[]>([]);
  const [favoriteEntries,setFavoriteEntries]=useState<FavoriteComic[]>([]);
  const shelfBackAction=useRef<(()=>void)|null>(null);
  const [favoritePath,setFavoritePath]=useState<{id:string;name:string}[]>([]);
  const [favoriteShelfQuery,setFavoriteShelfQuery]=useState(()=>initialFavoriteShelfQuery(initialShelfSort(breezeStorage,'favorite')));
  const [downloadPath,setDownloadPath]=useState<{id:string;name:string}[]>([]);
  const [downloads,setDownloads]=useState<OfflineComic[]>([]);
  const localSourceOption={id:localComicSource,name:locale==='en_US'?'Local comics':'本地漫画',enabled:true};
  const shelfAvailable=availableShelfSourceIds([localComicSource],installedPlugins);
  const downloadSourceOptions=downloadShelfSourceOptions([...installedPlugins,localSourceOption],downloads),downloadAvailable=downloadSourceOptions.map(item=>item.id);
  const [downloadShelfQuery,setDownloadShelfQuery]=useState(()=>({...initialDownloadShelfQuery(downloadAvailable),sort:initialShelfSort(breezeStorage,'download')}));
  const [historyShelfQuery,setHistoryShelfQuery]=useState(()=>({...initialHistoryShelfQuery(shelfAvailable),sort:initialShelfSort(breezeStorage,'history') as 'dd'|'da'}));
  const [historySelection,setHistorySelection]=useState<Set<string>|null>(null);
  const [shelfSettingsOpen,setShelfSettingsOpen]=useState(false);
  const [shelfSearchExpanded,setShelfSearchExpanded]=useState(false),[shelfFilterOpen,setShelfFilterOpen]=useState(false),[shelfBusy,setShelfBusy]=useState(false);
  const [shelfRemember,setShelfRemember]=useState(()=>({favorite:remembersShelfSort(breezeStorage,'favorite'),history:remembersShelfSort(breezeStorage,'history'),download:remembersShelfSort(breezeStorage,'download')}));
  const lastShelfTab=useRef<ShelfTab|null>(initialScreen==='favorites'||initialScreen==='history'||initialScreen==='downloads'?initialScreen:null);
  useEffect(()=>{if(screen==='favorites'||screen==='history'||screen==='downloads')lastShelfTab.current=screen;},[screen]);
  useEffect(()=>{if(mainFocused)setShelfRemember({favorite:remembersShelfSort(breezeStorage,'favorite'),history:remembersShelfSort(breezeStorage,'history'),download:remembersShelfSort(breezeStorage,'download')});},[mainFocused]);
  const [favoriteSources,setFavoriteSources]=useState<Set<string>>(()=>new Set(shelfAvailable));
  const previousShelfSources=useRef<string[]>(shelfAvailable);
  useEffect(()=>{const next=availableShelfSourceIds([localComicSource],installedPlugins),previous=previousShelfSources.current;if(previous.length===next.length&&previous.every((id,index)=>id===next[index]))return;previousShelfSources.current=next;setFavoriteSources(current=>new Set(reconcileShelfSourceChange([...current],previous,next)));setHistoryShelfQuery(current=>({...current,sources:reconcileShelfSourceChange(current.sources,previous,next)}));},[installedPlugins]);
  const previousDownloadSources=useRef<string[]>(downloadAvailable);
  useEffect(()=>{const previous=previousDownloadSources.current,next=downloadAvailable;if(previous.length===next.length&&previous.every((id,index)=>id===next[index]))return;previousDownloadSources.current=next;setDownloadShelfQuery(current=>({...current,sources:reconcileShelfSourceChange(current.sources,previous,next)}));},[installedPlugins,downloads]);
  const folderStore=useMemo(()=>screen==='favorites'||screen==='downloads'?createHtyfFolderShelfStore():null,[screen]);
  const [favorite,setFavorite]=useState(false);
  const [followEntries,setFollowEntries]=useState<FollowRecord[]>([]);
  useEffect(()=>{if(screen!=='more'||!mainFocused)return;try{setFollowEntries(followStore.list());}catch(error){setError(message(error));}},[screen,mainFocused]);
  const followUpdateCount=useMemo(()=>followEntries.reduce((count,item)=>count+(unreadFollowCount(item,historyStore.get(item.source,item.comicId))>0?1:0),0),[followEntries,screen]);
  const followsOpen=useRef(false),followsUnderlyingScreen=useRef<Screen>('search');
  const detailOriginScreen=(origin:DetailOrigin):Screen=>origin==='follows'?followsUnderlyingScreen.current:origin==='aggregate'?aggregateUnderlyingScreen.current:origin;
  const [following,setFollowing]=useState(false);
  const [followFilter,setFollowFilter]=useState<'all'|'unread'>('all');
  const [followSort,setFollowSort]=useState<'lastRead'|'update'>('lastRead');
  const [cloudFavorite,setCloudFavorite]=useState(false);
  const [liked,setLiked]=useState(false);
  const [detailCollectionTarget,setDetailCollectionTarget]=useState<string|undefined>();
  const [favoritePrompt,setFavoritePrompt]=useState<{id:number;input:Record<string,unknown>;resolve:(value:Record<string,unknown>|null)=>void}|null>(null);
  const favoritePromptSeq=useRef(0);
  const [favoriteFolders,setFavoriteFolders]=useState<{store:ReturnType<typeof createHtyfFolderShelfStore>;initial:(string|null)[]}|null>(null);
  const [offlineComic,setOfflineComic]=useState<OfflineComic|null>(null);
  const offlineSearchParent=useRef<OfflineComic|null>(null);
  const [pendingOfflineAction,setPendingOfflineAction]=useState<{source:string;record:OfflineComic;action:Record<string,unknown>}|null>(null);
  const pendingOfflineActionRef=useRef(pendingOfflineAction);pendingOfflineActionRef.current=pendingOfflineAction;
  const [offlineMode,setOfflineMode]=useState(false);
  const offlineOrigin=useRef<'downloads'|'favorites'|'history'>('downloads');
  const offlineReturnScreen=useRef<'detail'|'offlineDetail'>('offlineDetail');
  const [downloadProgress,setDownloadProgress]=useState('');
  const [sliderPreview,setSliderPreview]=useState<number|null>(null);
  const [retryUntilSuccess,setRetryUntilSuccess]=useState(()=>readRetryDownloadUntilSuccess(breezeStorage));
  const toggleRetryUntilSuccess=()=>{const value=!readRetryDownloadUntilSuccess(breezeStorage);saveRetryDownloadUntilSuccess(breezeStorage,value);setRetryUntilSuccess(value);};
  const [downloadTasks,setDownloadTasks]=useState<DownloadTask[]>(()=>htyfDownloadQueue.list());
  // 阅读中跳过逐图进度渲染，任务结束、失败和取消仍立即刷新。
  const pendingDownloadProgress=useRef(false);
  useEffect(()=>{
    if(screen!=='reader'&&pendingDownloadProgress.current){
      pendingDownloadProgress.current=false;
      setDownloadTasks(htyfDownloadQueue.list());
    }
  },[screen]);
  useEffect(()=>{let mounted=true;const refresh=(event?:'progress'|'change')=>{
    if(event==='progress'){
      pendingDownloadProgress.current=screenRef.current==='reader';
      if(!pendingDownloadProgress.current)setDownloadTasks(htyfDownloadQueue.list());
      return;
    }
    pendingDownloadProgress.current=false;
    setDownloadTasks(htyfDownloadQueue.list());setDownloadVersion(value=>value+1);setDownloads(offlineLibrary.list());};const unsubscribe=htyfDownloadQueue.subscribe(refresh);void (async()=>{const root=`${jssdk.getDocumentDir()}/breeze/download`;try{const stageErrors:string[]=[];for(const recover of [recoverHtyfComicImportStages,recoverHtyfComicZipCopies,recoverReaderExports])try{const count=await recover();if(count)stageErrors.push(`${count} 个导入缓存尚未清理`);}catch(error){stageErrors.push(`导入缓存恢复失败：${message(error)}`);}const stageError=stageErrors.join('；');const imports=await recoverHtyfComicImports(root),cleanups=await recoverHtyfComicDownloadCleanups(root);if(mounted&&(stageError||imports||cleanups))setError([stageError,imports?`${imports} 本漫画的导入恢复尚未完成`:'',cleanups?`${cleanups} 本漫画的下载清理尚未完成`:''].filter(Boolean).join('；'));htyfDownloadQueue.start();if(mounted)refresh();}catch(error){if(mounted)setError(`下载恢复失败：${message(error)}`);}})();refresh();return()=>{mounted=false;unsubscribe();};},[]);
  const pendingOpen=useRef(new PendingSourceAction<{source:string;comicId:string;title:string;origin:DetailOrigin}>());
  const [waitingOpen,setWaitingOpen]=useState(false);
  const [keyword, setKeyword] = useState('');
  const [searchHistory,setSearchHistory]=useState(()=>searchHistoryStore.list());
  const [newestSearchFirst,setNewestSearchFirst]=useState(true);
  const rememberSearch=(value:string,aggregateMode:boolean)=>setSearchHistory(searchHistoryStore.add(value,aggregateMode));
  const searchExtern=useRef<Record<string,unknown>>({});
  const lastSearch=useRef('');
  const [discoverDialogs,setDiscoverDialogs]=useState<Array<{key:number;id:string;title:string;source:string;owner:string}>>([]);
  const discoverDialogSequence=useRef(0);
  const [discoverFunctions,setDiscoverFunctions]=useState<Array<{routeId:number;id:string;title:string;source:string}>>([]);
  const discoverFunctionSequence=useRef(0);
  const [discoverList,setDiscoverList]=useState<{tab:HomeTab;source:string}|null>(null),[discoverListFilterReady,setDiscoverListFilterReady]=useState(false);
  const discoverListRef=useRef<PluginSceneHandle>(null),discoverListOpen=useRef(false);
  const homeRef=useRef<PluginHomeHandle>(null);
  const cloudFavoriteRef=useRef<PluginHomeHandle>(null);
  const [searchOrigin,setSearchOrigin]=useState<SearchOrigin>(null);
  const [searchResultFromInput,setSearchResultFromInput]=useState(false);
  const [homeSearchInput,setHomeSearchInput]=useState(false);
  const homeSearchAutoFocus=useRef(false);
  const [singleSearchInput,setSingleSearchInput]=useState(false);
  type PendingDiscoverAction={id:string;kind:'search'|'settings'|'action';action?:Record<string,unknown>};
  const pendingDiscoverAction=useRef<PendingDiscoverAction|null>(null);const [discoverAction,setDiscoverAction]=useState<PendingDiscoverAction|null>(null);
  const singleSearchAutoFocus=useRef(false);
  const [advancedSearch,setAdvancedSearch]=useState<AdvancedSearch|null>(null);
  const [homeVisited,setHomeVisited]=useState(initialScreen==='home');
  const runtimeDisposer=useRef(new RuntimeDisposer<Runtime>());
  const [warmup]=useState(()=>new PluginWarmup<Runtime>(openHtyfComicPlugin,(id,error)=>console.warn('图源初始化失败',id,message(error))));
  useEffect(()=>()=>warmup.dispose(),[warmup]);
  useEffect(()=>{warmup.sync(installedPlugins,source);},[warmup,installedPlugins,source]);
  const retainedHomeRef=useRef<{source:string;runtime:Runtime;images:ReturnType<typeof createHtyfReadImageService>|null}|null>(null);
  const [retainedHome,setRetainedHome]=useState<typeof retainedHomeRef.current>(null);
  useEffect(()=>()=>{runtimeDisposer.current.dispose(retainedHomeRef.current?.runtime);retainedHomeRef.current=null;},[]);
  const [cloudFavoriteVisited,setCloudFavoriteVisited]=useState(initialScreen==='cloudFavorites');
  const [cloudFavoriteOrigin,setCloudFavoriteOrigin]=useState<'search'|'home'>('search');
  const [results, setResults] = useState<SearchResult | null>(null);
  const [detailLayout,setDetailLayout]=useState(()=>breezeStorage.getString('bookshelf:detailLayout')==='true');
  const [bookmarkPicking,setBookmarkPicking]=useState(false),[pickedBookmarkId,setPickedBookmarkId]=useState<string|null>(null);
  const [bookmarks,setBookmarks]=useState<SearchBookmark[]>(()=>searchBookmarkStore.list());
  const bookmarkRoute=useRef(new BookmarkRouteLifecycle<SearchOrigin>()).current;
  const [bookmarkSources,setBookmarkSources]=useState<string[]>([]),[bookmarkAscending,setBookmarkAscending]=useState(false),[bookmarkFilterOpen,setBookmarkFilterOpen]=useState(false);
  const [bookmarkProbePages,setBookmarkProbePages]=useState(()=>readBookmarkProbePages(breezeStorage));
  const [pendingBookmark,setPendingBookmark]=useState<SearchBookmark|null>(null);
  const pendingBookmarkRef=useRef<SearchBookmark|null>(null);
  const [bookmarkHighlight,setBookmarkHighlight]=useState<string|null>(null);
  useEffect(()=>{if(!results){setBookmarkPicking(false);setPickedBookmarkId(null);setBookmarkHighlight(null);}},[!!results]);
  const [failedSearch,setFailedSearch]=useState<SearchAttempt|null>(null);
  const [searchPending,setSearchPending]=useState(false);
  const [maskedKeywords,setMaskedKeywords]=useState(()=>maskedKeywordStore.list());
  const [maskedDialog,setMaskedDialog]=useState(false);
  const visibleSearchItems=useMemo(()=>filterMaskedComics(results?.items??[],maskedKeywords),[results,maskedKeywords]);
  const aggregateOpen=useRef(false),aggregateResultOpen=useRef(false),aggregateUnderlyingScreen=useRef<Screen>('search');
  const [aggregate,setAggregate]=useState<{id:number;keyword:string;extern:Record<string,unknown>;sources:AggregateSource[]}|null>(null);
  const aggregateSequence=useRef(0);
  const aggregateHomeParent=useRef<{source:string}|null>(null);
  const aggregateSearchParent=useRef<SearchOrigin>(null);
  const pendingAggregateReturn=useRef<{source:string;keyword:string}|null>(null);
  const aggregateSelection=useRef<Record<string,boolean>|null>(null);
  const [aggregateSelectorOpen,setAggregateSelectorOpen]=useState(false),[aggregateDraft,setAggregateDraft]=useState<Record<string,boolean>>({});
  const [pendingAggregateSearch,setPendingAggregateSearch]=useState<{source:string;keyword:string;extern:Record<string,unknown>}|null>(null);
  const pendingAggregateRef=useRef(new PendingSourceAction<{source:string;keyword:string;extern:Record<string,unknown>}>());
  const [detail, setDetail] = useState<Detail | null>(null);
  const [detailReversed,setDetailReversed]=useState(false);
  const [descriptionExpanded,setDescriptionExpanded]=useState(false);
  const [collapsedDetailGroups,setCollapsedDetailGroups]=useState<Set<string>>(()=>new Set());
  const [selectingDownloads,setSelectingDownloads]=useState(false);
  const offlineChapterList=useRef<OfflineChapterListHandle>(null);
  const [offlineSelection,setOfflineSelection]=useState<{count:number;total:number}|null>(null);
  const [selectedDownloadIds,setSelectedDownloadIds]=useState<Set<string>>(()=>new Set());
  const [downloadVersion,setDownloadVersion]=useState(0);
  const [comic, setComic] = useState({id:'', title:''});
  useEffect(()=>{setFavoriteFolders(null);},[screen,source,comic.id]);
  const detailDownloadedIds=useMemo(()=>downloadedChapterIds(offlineLibrary.get(source,comic.id)),[source,comic.id,downloadVersion]);
  const detailSearchBack=useRef<DetailReturnState[]>([]),recommendationBack=useRef<DetailReturnState[]>([]),detailOffsets=useRef(new Map<string,number>());
  const [detailLists,setDetailLists]=useState<Array<{id:number;tab:HomeTab;parent:DetailListParent}>>([]);
  const detailListRef=useRef<SectionList<{chapter:OnlineChapter;index:number},{title:string;items:Array<{chapter:OnlineChapter;index:number}>}>>(null),detailRestore=useRef(new DetailScrollRestore()).current;
  const detailDimensions=useRef({viewport:0,content:0}),detailRestoreTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const tryRestoreDetailScroll=(key:string)=>{const {viewport,content}=detailDimensions.current,target=detailRestore.target(key,viewport,content),ticket=detailRestore.ticket();if(target!==null)requestAnimationFrame(()=>{if(detailRestore.isPending(key,ticket))detailListRef.current?.getScrollResponder()?.scrollTo({y:target,animated:false});});};
  useEffect(()=>()=>{if(detailRestoreTimer.current)clearTimeout(detailRestoreTimer.current);},[]);
  const detailListSequence=useRef(0);
  const activeDetailList=useRef(0);activeDetailList.current=detailLists[detailLists.length-1]?.id??0;
  const detailSceneRefs=useRef(new Map<number,PluginSceneHandle>());
  const [detailFilterReady,setDetailFilterReady]=useState<Record<number,boolean>>({});
  const detailFilterCallbacks=useMemo(()=>new Map(detailLists.map(entry=>[entry.id,(ready:boolean)=>setDetailFilterReady(old=>{if(!!old[entry.id]===ready)return old;const next={...old};if(ready)next[entry.id]=true;else delete next[entry.id];return next;})])),[detailLists]);
  useEffect(()=>{setSelectingDownloads(false);setSelectedDownloadIds(new Set());},[source,comic.id]);
  const [snapshot, setSnapshot] = useState<ReadSnapshot | null>(null);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [history, setHistory] = useState<ReadHistory | null>(null);
  const [resumePage, setResumePage] = useState(2);
  const [jumpEpoch,setJumpEpoch]=useState(0);
  const [streamEpoch,setStreamEpoch]=useState(0);
  const [pickerReverse,setPickerReverse]=useState(false);
  useEffect(()=>{if(screen!=='reader')setPickerReverse(breezeStorage.getString('bookshelf:reverseChapters')==='true');},[screen]);
  const [chapterPicker,setChapterPicker]=useState(false);
  const fullImage=!isFocused,previewOpening=useRef(false);
  useEffect(()=>{if(isFocused)previewOpening.current=false;},[isFocused]);
  const readyImages=useRef(new ReadyReaderImages<ReadPage>()).current;
  const screenRef=useRef(screen);screenRef.current=screen;
  const lastMainScreen=useRef<MainScreen>(initialScreen);
  if(screen==='home'||screen==='cloudFavorites'||screen==='favorites'||screen==='history'||screen==='downloads'||screen==='discover'||screen==='more')lastMainScreen.current=screen;
  const currentReaderPage=useRef(2);
  const streamPosition=useRef<StreamPosition|null>(null),streamSeed=useRef<StreamSeed|null>(null);
  const [streamRevision,setStreamRevision]=useState(0);
  const readerEvents=useRef(new ReaderEventGate()).current,readerGeneration=readerEvents.capture();
  const captureStream=(position:StreamPosition)=>{if(!readerEvents.accepts(readerGeneration))return;const previous=streamPosition.current;streamPosition.current=position;if(previous?.chapters!==position.chapters||previous?.currentKey!==position.currentKey)setStreamRevision(value=>value+1);};
  const boundaryGate=useRef(false),boundaryFailed=useRef(false);
  const chapterCache=useRef(new ChapterPrefetch<ReadSnapshot>(4,value=>value.docs.length>0));
  const [,setChapterCacheVersion]=useState(0);
  useEffect(()=>chapterCache.current.subscribe(()=>setChapterCacheVersion(value=>value+1)),[]);
  const [globalReadMode,setReadMode]=useState<ReadMode>(()=>{const value=breezeStorage.getString('reader:mode');return value==='ltr'||value==='rtl'?value:'column';});
  const [globalDoublePage,setDoublePage]=useState(()=>breezeStorage.getString('reader:double')==='true');
  const [globalLeadingBlank,setLeadingBlank]=useState(()=>breezeStorage.getString('reader:leadingBlank')==='true');
  const [globalShowCards,setGlobalShowCards]=useState(()=>breezeStorage.getString('reader:showChapterTransitionCard')!=='false');
  const [globalDoublePageSeamless,setDoublePageSeamless]=useState(()=>breezeStorage.getString('reader:doublePageSeamless')==='true');
  const [globalTapMode,setTapMode]=useState<TapPageTurnMode>(()=>{const mode=breezeStorage.getString('reader:tapMode');return mode==='fullScreen'||mode==='leftHand'?mode:'rightHand';});
  const [leftHandMode,setLeftHandMode]=useState(()=>breezeStorage.getString('reader:leftHandMode')==='true');
  const [clickCoverToRead,setClickCoverToRead]=useState(()=>readClickCoverToRead(breezeStorage));
  const preferenceSource=offlineMode&&offlineComic?offlineComic.source:source;
  const [preferenceVersion,setPreferenceVersion]=useState(0),[preferenceScope,setPreferenceScope]=useState<'global'|'comic'>('global');
  const [syncRevision,setSyncRevision]=useState(0),appliedSyncRevision=useRef(0);
  useEffect(()=>subscribeReaderSync(()=>setSyncRevision(value=>value+1)),[]);
  useEffect(()=>subscribeSourceRestore(()=>{
    warmup.dispose();
    const retained=retainedHomeRef.current;
    if(retained)runtimeDisposer.current.dispose(retained.runtime);
    retainedHomeRef.current=null;setRetainedHome(null);setHomeVisited(false);
    const restored=pluginRegistry.list();
    const selected=initialHomeSource(breezeStorage,restored,[],'',DEFAULT_SOURCE_ID);
    sourceGate.current=new SourceGate(selected);
    setInstalledPlugins(restored);setRuntime(null);setRuntimeSource('');setSourceLoading(true);
    setSource(selected);setSourceRevision(value=>value+1);
  }),[warmup]);
  useEffect(()=>{if(!syncRevision||appliedSyncRevision.current===syncRevision||screen==='reader')return;try{const histories=historyStore.list(),favorites=favoriteStore.list(),follows=followStore.list(),store=createHtyfFolderShelfStore(),path=reconcileFavoritePath(favoritePath,parent=>store.children('favorite',parent));const current=comic.id?{history:historyStore.get(preferenceSource,comic.id),favorite:!!favoriteStore.get(preferenceSource,comic.id),following:!!followStore.get(preferenceSource,comic.id)}:null;appliedSyncRevision.current=syncRevision;setHistoryEntries(histories);setFavoriteEntries(favorites);setFollowEntries(follows);setFavoritePath(path);if(current){setHistory(current.history);setFavorite(current.favorite);setFollowing(current.following);}setPreferenceVersion(value=>value+1);}catch(error){setError(message(error));}},[syncRevision,screen,preferenceSource,comic.id,favoritePath]);
  useEffect(()=>{const auto=new AutoReaderSync(()=>readSyncSettings(breezeStorage),destination=>htyfReaderSync.sync(destination),error=>{const text=message(error);if(text!=='阅读同步正在进行')void jssdk.showToast({title:`自动同步失败：${text}`,type:'error'});});const run=(force=false)=>{if(AppState.currentState==='active')void auto.tick(force);};const unsubscribe=subscribeAutoSyncRequest(run),timer=setInterval(()=>run(),5*60*1000),lifecycle=AppState.addEventListener('change',state=>{if(state==='active')void auto.tick();});run();return()=>{auto.stop();unsubscribe();lifecycle.remove();clearInterval(timer);};},[]);
  const comicPreference=useMemo(()=>readComicPreference(breezeStorage,preferenceSource,comic.id),[preferenceSource,comic.id,preferenceVersion]);
  useEffect(()=>setPreferenceScope('global'),[preferenceSource,comic.id]);
  const updateComicPreference=(patch:ComicPreference)=>{writeComicPreference(breezeStorage,preferenceSource,comic.id,patch);setPreferenceVersion(value=>value+1);};
  const readMode=comicPreference.mode??globalReadMode,doublePage=comicPreference.double??globalDoublePage,leadingBlank=comicPreference.leadingBlank??globalLeadingBlank,doublePageSeamless=comicPreference.doublePageSeamless??globalDoublePageSeamless,tapMode=comicPreference.tapMode??globalTapMode;
  const showCards=comicPreference.showChapterTransitionCard??globalShowCards;
  const editShowCards=preferenceScope==='comic'?showCards:globalShowCards;
  const editReadMode=preferenceScope==='comic'?readMode:globalReadMode,editDoublePage=preferenceScope==='comic'?doublePage:globalDoublePage,editLeadingBlank=preferenceScope==='comic'?leadingBlank:globalLeadingBlank,editSeamless=preferenceScope==='comic'?doublePageSeamless:globalDoublePageSeamless,editTapMode=preferenceScope==='comic'?tapMode:globalTapMode;
  const [globalDoubleTapMode,setDoubleTapMode]=useState<DoubleTapMode>(()=>{const mode=breezeStorage.getString('reader:doubleTap');return mode==='zoom'||mode==='menu'?mode:'off';});
  const [globalTapInColumn,setTapInColumn]=useState(()=>breezeStorage.getString('reader:tapInColumn')==='true');
  const doubleTapSettings=resolveComicDoubleTapSettings(breezeStorage,preferenceSource,comic.id,globalDoubleTapMode,comicPreference),doubleTapMode=doubleTapSettings.mode,tapInColumn=comicPreference.tapInColumn??globalTapInColumn;
  const editDoubleTapMode=preferenceScope==='comic'?doubleTapMode:globalDoubleTapMode,editTapInColumn=preferenceScope==='comic'?tapInColumn:globalTapInColumn;
  const [menuVisible,setMenuVisible]=useState(true);
  const detailPreviewRef=useRef<DetailPreviewHandle>(null);
  const [readerSettingsOpen,setReaderSettingsOpen]=useState(false),[readerSettingsTab,setReaderSettingsTab]=useState<'read'|'gesture'|'info'|'comic'>('read');
  useEffect(()=>{if(screen!=='reader')setReaderSettingsOpen(false);},[screen]);
  const [globalNotchAdaptation,setNotchAdaptation]=useState(()=>breezeStorage.getString('reader:notchAdaptation')!=='false');
  const notchAdaptation=comicPreference.notchAdaptation??globalNotchAdaptation;
  const [globalKeepStatusBar,setKeepStatusBar]=useState(()=>breezeStorage.getString('reader:showStatusBar')==='true');
  const keepStatusBar=comicPreference.showStatusBar??globalKeepStatusBar;
  const editKeepStatusBar=preferenceScope==='comic'?keepStatusBar:globalKeepStatusBar;
  const screenDimensions=useWindowDimensions();
  const isLandscape=screenDimensions.width>screenDimensions.height;
  const physicalScreen=Dimensions.get('screen');
  const grid=searchResultGrid(screenDimensions.width,physicalScreen.width,physicalScreen.height);
  const comicColumns=detailLayout?searchDetailColumns(screenDimensions.width-20):grid.columns;
  const comicCardWidth=detailLayout?(screenDimensions.width-20-(comicColumns-1)*10)/comicColumns:grid.cardWidth;
  const [shelfDisplay,setShelfDisplay]=useState(()=>readShelfDisplay(breezeStorage));
  const shelfPhone=Math.min(physicalScreen.width,physicalScreen.height)<600;
  const shelfLayout=shelfGrid(screenDimensions.width,shelfPhone,detailLayout,shelfDisplay.columns,{columns:comicColumns,cardWidth:comicCardWidth});
  const shelfMode=screen==='favorites'?shelfDisplay.favorite:screen==='downloads'?shelfDisplay.download:'tree';
  const currentShelfQuery=screen==='favorites'?favoriteShelfQuery:screen==='history'?historyShelfQuery:downloadShelfQuery;
  const sourceOptions=installedPlugins.filter(item=>item.enabled).map(item=>({id:item.id,name:item.name}));
  const shelfSources=[...sourceOptions.filter(item=>item.id!==localComicSource),localSourceOption];
  const visibleSources=screen==='downloads'?downloadSourceOptions:shelfSources;
  const selectedShelfSources=screen==='favorites'?favoriteSources:new Set(screen==='history'?historyShelfQuery.sources:downloadShelfQuery.sources);
  const filterActive=shelfMode!=='tree'||currentShelfQuery.sort!=='dd'||(selectedShelfSources.size>0&&visibleSources.some(item=>!selectedShelfSources.has(item.id)));
  const [readerOrientation,setReaderOrientation]=useState<ReaderOrientation>(()=>readReaderOrientation(breezeStorage.getString('reader:orientation')));
  const deviceScreen=Dimensions.get('screen');
  const readerTablet=isReaderTablet(deviceScreen.width,deviceScreen.height);
  const [globalAutoDoubleLandscape,setAutoDoubleLandscape]=useState(()=>breezeStorage.getString('reader:autoDoubleLandscape')==='true');
  const autoDoubleLandscape=comicPreference.autoDoubleLandscape??globalAutoDoubleLandscape;
  const editAutoDoubleLandscape=preferenceScope==='comic'?autoDoubleLandscape:globalAutoDoubleLandscape;
  const autoDoubleInput=useRef({globalDoublePage,comicDouble:comicPreference.double});autoDoubleInput.current={globalDoublePage,comicDouble:comicPreference.double};
  const orientationController=useRef(new OrientationController(jssdk));
  useEffect(()=>{if(screen!=='reader'||readerTablet)return;return()=>{void orientationController.current.dispose().catch(()=>{});};},[screen,readerTablet]);
  useEffect(()=>{if(screen==='reader'&&!readerTablet)void orientationController.current.set(readerOrientation).catch(error=>setError(message(error)));},[screen,readerTablet,readerOrientation]);
  useEffect(()=>{if(screen!=='reader')return;const {globalDoublePage:global,comicDouble}=autoDoubleInput.current;const change=autoDoubleChange(autoDoubleLandscape,isLandscape,global,comicDouble);if(!change)return;if(change.reposition){const catalog=offlineMode?offlineComic?.chapters.map(item=>item.chapter)??[]:detail?.chapters??[];streamSeed.current=streamPosition.current?mapStreamDoublePageToggle(streamPosition.current,change.globalDouble,leadingBlank,catalog):null;if(!streamSeed.current)currentReaderPage.current=pageAfterDoublePageToggle(currentReaderPage.current,comicDouble??global,change.globalDouble,leadingBlank,snapshot?.docs.length??0);setResumePage(currentReaderPage.current);}if(global!==change.globalDouble){readerEvents.advance();setDoublePage(change.globalDouble);breezeStorage.set('reader:double',String(change.globalDouble));}},[screen,autoDoubleLandscape,isLandscape,preferenceSource,comic.id]);
  const colorScheme=useColorScheme();
  const [appThemeMode,setAppThemeMode]=useState<AppThemeMode>(()=>readAppThemeMode(breezeStorage));
  const [legacyNavigation,setLegacyNavigation]=useState(()=>breezeStorage.getString('appearance:legacyNavigation')==='true');
  const [visibleDetailActions,setVisibleDetailActions]=useState(()=>readDetailActions(breezeStorage));
  const [showSubscriptions,setShowSubscriptions]=useState(()=>readShowSubscriptions(breezeStorage));
  const [showSearchBookmark,setShowSearchBookmark]=useState(()=>readShowSearchBookmark(breezeStorage));
  useEffect(()=>{if(!mainFocused)return;setAppThemeMode(readAppThemeMode(breezeStorage));setNotchAdaptation(breezeStorage.getString('reader:notchAdaptation')!=='false');setLeftHandMode(breezeStorage.getString('reader:leftHandMode')==='true');setClickCoverToRead(readClickCoverToRead(breezeStorage));setDetailLayout(breezeStorage.getString('bookshelf:detailLayout')==='true');setLegacyNavigation(breezeStorage.getString('appearance:legacyNavigation')==='true');setShowSearchBookmark(readShowSearchBookmark(breezeStorage));setShowSubscriptions(readShowSubscriptions(breezeStorage));setVisibleDetailActions(readDetailActions(breezeStorage));setLocale(infoLocale());setShownTabs(visibleTabs(breezeStorage));setMaskedKeywords(maskedKeywordStore.list());setBookmarkProbePages(readBookmarkProbePages(breezeStorage));setRetryUntilSuccess(readRetryDownloadUntilSuccess(breezeStorage));},[mainFocused]);
  useEffect(()=>globalReaderSettingsBridge.bind(()=>{setAppThemeMode(readAppThemeMode(breezeStorage));setNotchAdaptation(breezeStorage.getString('reader:notchAdaptation')!=='false');setPreferenceScope('global');setReaderSettingsTab('read');setReaderSettingsOpen(true);}),[]);
  const darkTheme=isDarkTheme(appThemeMode,colorScheme),themeColors=useCalm(darkTheme);
  // 宿主会在加载小程序后命令式设置颜色，需在页面切换时重新应用。
  useEffect(()=>{if(topRoute==='GlobalSettings'||topRoute==='AppearanceSettings'||topRoute==='ThemeColor'||topRoute==='FontSettings'||topRoute==='ContentNetworkSettings'||topRoute==='BackupSettings'||topRoute==='StorageSettings'||topRoute==='CacheSettings'||topRoute==='AppBehaviorSettings'||topRoute==='SyncSettings'||topRoute==='SyncConfig'||topRoute==='DownloadTasks'||topRoute==='BookshelfSettings'||topRoute==='StandalonePluginSettings')return;StatusBar.setBarStyle(darkTheme&&(screen==='reader'||(topRoute==='Detail'&&(screen==='detail'||screen==='offlineDetail'))||(topRoute==='Aggregate'||((topRoute==='SearchFlow'||topRoute==='AggregateResult')&&screen==='search'))||(mainFocused&&(screen==='home'||screen==='cloudFavorites'||screen==='favorites'||screen==='history'||screen==='downloads'||screen==='discover'||screen==='more')))?'light-content':'dark-content');},[screen,darkTheme,menuVisible,mainFocused,topRoute]);
  useEffect(()=>()=>{StatusBar.setBarStyle('default');},[]);
  const [globalDisplay,setDisplay]=useState(()=>readDisplaySettings(breezeStorage));
  const [einkSettings,setEinkSettings]=useState(()=>readEinkSettings(breezeStorage));
  const einkCounter=useRef(new EinkTurnCounter()).current;
  useEffect(()=>{if(mainFocused){setEinkSettings(readEinkSettings(breezeStorage));setDisplay(readDisplaySettings(breezeStorage));}},[mainFocused]);
  const einkFlash=useEinkFlash();
  const updateEink=(patch:Partial<EinkSettings>)=>setEinkSettings(old=>{const next={...old,...patch,...(patch.enabled!==undefined?{detectionHandled:true}:{})};saveEinkSettings(breezeStorage,next);return next;});
  useEffect(()=>{let active=true;const detect=async()=>{const existing=readEinkSettings(breezeStorage);if(existing.detectionHandled)return;let detected=false;try{if(Platform.OS==='android'){const [manufacturer,device]=await Promise.all([getManufacturer(),getDevice()]);detected=isEinkDevice(Platform.OS,[getBrand(),manufacturer,getModel(),device]);}}catch{/* 与源端一致，检测失败按普通设备处理。 */}if(!active)return;const latest=readEinkSettings(breezeStorage);if(latest.detectionHandled)return;const next={...latest,enabled:detected,detectionHandled:true};saveEinkSettings(breezeStorage,next);setEinkSettings(next);if(detected)setDisplay(previous=>{const updated={...previous,noAnimation:true,einkOptimization:true};saveDisplaySettings(breezeStorage,updated);return updated;});};void detect();return()=>{active=false;};},[]);
  const display={...globalDisplay,...comicPreference.display};
  const editDisplay=preferenceScope==='comic'?display:globalDisplay;
  const [globalPreload,setPreload]=useState(()=>readPreloadSettings(breezeStorage));
  const preload={...globalPreload,...comicPreference.preload};
  const editPreload=preferenceScope==='comic'?preload:globalPreload;
  const [globalInfoSettings,setInfoSettings]=useState(()=>readReaderInfoSettings(breezeStorage));
  const infoSettings={...globalInfoSettings,...comicPreference.info};
  const editInfoSettings=preferenceScope==='comic'?infoSettings:globalInfoSettings;
  const [readerTransition,setReaderTransition]=useState(false);
  const updateInfo=(patch:Partial<ReaderInfoSettings>)=>{if(preferenceScope==='comic')updateComicPreference({info:patch});else setInfoSettings(previous=>{const next={...previous,...patch};saveReaderInfoSettings(breezeStorage,next);return next;});};
  const updatePreload=(patch:Partial<PreloadSettings>)=>{if(preferenceScope==='comic')updateComicPreference({preload:patch});else setPreload(previous=>{const next={...previous,...patch};savePreloadSettings(breezeStorage,next);return next;});};
  const updateDisplay=(patch:Partial<DisplaySettings>)=>{if(preferenceScope==='comic')updateComicPreference({display:patch});else setDisplay(previous=>{const next={...previous,...patch};saveDisplaySettings(breezeStorage,next);return next;});};
  const background=readerBackground(display.background,darkTheme);
  const filterOpacity=readerFilterOpacity(display,darkTheme);
  const [globalAutoSettings,setAutoSettings]=useState(()=>readAutoReadSettings(breezeStorage));
  const autoSettings={...globalAutoSettings,...comicPreference.auto};
  const editAutoSettings=preferenceScope==='comic'?autoSettings:globalAutoSettings;
  const updateAutoSettings=(patch:Partial<AutoReadSettings>)=>{if(preferenceScope==='comic')updateComicPreference({auto:patch});else setAutoSettings(previous=>{const next={...previous,...patch};saveAutoReadSettings(breezeStorage,next);return next;});};
  const autoRead=autoSettings.enabled;
  const [autoPaused,setAutoPaused]=useState(false);
  useEffect(()=>{if(!autoRead)setAutoPaused(false);},[autoRead]);
  useEffect(()=>{if(screen!=='reader')setAutoPaused(false);},[screen,preferenceSource,comic.id]);
  const [busy, setBusy] = useState(false);
  const [sourceLoading,setSourceLoading]=useState(true);
  const [sourceSelectorOpen,setSourceSelectorOpen]=useState(false);
  const pendingHomeSource=useRef<string|null>(null);
  const initialSourceLoad=useRef(true);
  const homeCapabilityCache=useRef(new Map<string,{bundle:string;available:boolean}>());
  const [homeSourceIds,setHomeSourceIds]=useState<string[]>([]),[homeSourcesLoading,setHomeSourcesLoading]=useState(false);
  const [searchMoreFailed,setSearchMoreFailed]=useState(false);
  const searchRequest=useRef<object|null>(null);
  const [sourceError,setSourceError]=useState('');
  const [error, setError] = useState('');
  const [login, setLogin] = useState<LoginBundle | null>(null);
  const [loginValues, setLoginValues] = useState<Record<string,string>>({});
  const [captchas, setCaptchas] = useState<Record<string,string>>({});
  const [slider,setSlider]=useState<{field:LoginField;values:Record<string,string>;resolve:(value:string|null)=>void}|null>(null);
  // 验证结果与导航返回可能发生在同一帧，ref 先同步清除，避免已完成的验证再次阻止出栈。
  const sliderRef=useRef<typeof slider>(null);
  useEffect(()=>()=>{cancelLoginSlider(sliderRef);},[]);
  const operation = useRef(0);
  const sourceGate=useRef(new SourceGate(source));
  const selectSource=(id:string,discardRetained=false)=>{
    if(!sourceGate.current.select(id))return false;
    searchFlowNavigation.cancel();
    detailListNavigation.cancelWaiting();
    if(discardRetained&&retainedHomeRef.current){runtimeDisposer.current.dispose(retainedHomeRef.current.runtime);retainedHomeRef.current=null;setRetainedHome(null);setHomeVisited(false);aggregateHomeParent.current=null;pendingAggregateReturn.current=null;setAggregate(null);}
    if(aggregateOpen.current&&aggregateHomeParent.current?.source===source&&homeVisited&&runtime&&runtimeSource===source&&!retainedHomeRef.current){const retained={source,runtime,images:onlineImages};retainedHomeRef.current=retained;setRetainedHome(retained);}
    operation.current++;setBusy(false);pendingSearchFlow.current=null;detailSearchBack.current=[];recommendationBack.current=[];detailOffsets.current.clear();setDetailLists([]);
    setRuntime(null);setRuntimeSource('');setSourceLoading(true);setSource(id);
    return true;
  };
  useEffect(() => {
    let active = true, opened: Runtime | null = null;
    const controller=new AbortController();
    searchFlowNavigation.cancel();detailListNavigation.cancelWaiting();pendingSearchFlow.current=null;detailSearchBack.current=[];recommendationBack.current=[];detailOffsets.current.clear();setDetailLists([]);chapterCache.current.clear();
    setRuntime(null);setRuntimeSource(''); setError('');setSourceError('');setSourceLoading(true); setResults(null);setFailedSearch(null);setSearchPending(false);setSearchMoreFailed(false);searchRequest.current=null; setDetail(null); setSnapshot(null); setHistory(null); if(!retainedHomeRef.current)setHomeVisited(false);setCloudFavoriteVisited(false);if(searchOrigin!=='subscriptions'&&!keepSearchOriginOnSourceChange(screenRef.current,searchFlowPresent,searchOrigin))setSearchOrigin(null);setSearchResultFromInput(false);setHomeSearchInput(false);setSingleSearchInput(false);setAdvancedSearch(null);searchExtern.current={};if(initialSourceLoad.current){initialSourceLoad.current=false;}else if(pendingHomeSource.current===source){setScreen('home');}else if(pendingDiscoverAction.current?.id===source){setScreen('discover');}else{const state=navigation.getState(),top=state.routes[state.index]?.name;const direct=shouldOpenSearchAfterSourceChange({screen:screenRef.current,top,flowPresent:searchFlowPresent,aggregateOpen:aggregateOpen.current,aggregateResultPresent,pendingAction:!!pendingOpen.current.peek()||!!pendingAggregateRef.current.peek()||!!pendingOfflineActionRef.current||!!pendingBookmarkRef.current||!!pendingAggregateReturn.current});if(direct)openMainSearch(()=>{setSearchOrigin(lastMainScreen.current);setScreen('search');});else setScreen('search');}
    const installed=pluginRegistry.get(source);
    if(!source){sourceGate.current.settle(source);setSourceLoading(false);return ()=>{active=false;controller.abort();};}
    const retained=retainedHomeRef.current;const opening=retained?.source===source?Promise.resolve(retained.runtime):Promise.resolve().then(()=>installed?.enabled?(warmup.take(source,installed.bundle,controller.signal)??openHtyfComicPlugin(source,installed.bundle,controller.signal)):openHtyfBuiltinPlugin(source,controller.signal));
    opening.then(value => {opened=value;if(active){sourceGate.current.settle(source);setRuntime(value);setRuntimeSource(source);setSourceLoading(false);if(screenRef.current==='home')setHomeVisited(true);if(retainedHomeRef.current?.runtime===value){retainedHomeRef.current=null;setRetainedHome(null);}const aggregateReturn=pendingAggregateReturn.current;if(aggregateReturn?.source===source){pendingAggregateReturn.current=null;setKeyword(aggregateReturn.keyword);setHomeVisited(true);setHomeSearchInput(true);setSearchOrigin('home');setScreen('search');}if(pendingHomeSource.current===source){pendingHomeSource.current=null;setHomeVisited(true);if(screenRef.current==='home')setScreen('home');}}else if(retainedHomeRef.current?.runtime!==value)runtimeDisposer.current.dispose(value);}, e=>{if(active){sourceGate.current.settle(source);if(pendingHomeSource.current===source)pendingHomeSource.current=null;const aggregateReturn=pendingAggregateReturn.current;if(aggregateReturn?.source===source){pendingAggregateReturn.current=null;aggregateHomeParent.current=null;}const bookmarkPending=pendingBookmarkRef.current;if(bookmarkPending?.source===source){pendingBookmarkRef.current=null;setPendingBookmark(null);setError(message(e));setSourceLoading(false);}else {const pending=pendingOfflineActionRef.current;if(pending?.source===source){restoreOfflineDetail(pending.record);setPendingOfflineAction(null);setError(message(e));}else {const open=pendingOpen.current.take(source),aggregatePending=pendingAggregateRef.current.take(source);if(open){setWaitingOpen(false);setScreen(detailOriginScreen(open.origin));setError(message(e));}else if(aggregatePending){setPendingAggregateSearch(null);setScreen(aggregateUnderlyingScreen.current);setError(message(e));}else setSourceError(aggregateReturn?.source===source?`恢复首页图源失败：${message(e)}`:message(e));}setSourceLoading(false);}}});
    return () => {active=false;operation.current++;controller.abort();if(opened&&retainedHomeRef.current?.runtime!==opened)runtimeDisposer.current.dispose(opened);};
  }, [source,sourceRevision,warmup]);
  useEffect(()=>{let active=true;setDefaultSourceLoading(true);setDefaultSourceError('');void initializeDefaultSource({store:breezeStorage,registry:pluginRegistry,fetchCatalog:fetchCloudCatalog,install:item=>installCloudPlugin({item,registry:pluginRegistry,inspect:inspectHtyfPlugin,builtinIds:[],replaceExisting:false})}).then(()=>{if(active)setInstalledPlugins(pluginRegistry.list());},error=>{if(active)setDefaultSourceError(`默认图源安装失败：${message(error)}`);}).finally(()=>{if(active)setDefaultSourceLoading(false);});return()=>{active=false;};},[defaultSourceAttempt]);
  useEffect(()=>{if(screen!=='home'||source||sourceLoading)return;const next=initialHomeSource(breezeStorage,installedPlugins,[],'',DEFAULT_SOURCE_ID);if(next){pendingHomeSource.current=next;selectSource(next);}},[screen,source,sourceLoading,installedPlugins]);
  const onlineImages = useMemo(() => {
    const roots={download:`${jssdk.getDocumentDir()}/breeze/download`,cache:`${jssdk.getCachesDir()}/breeze/images`};
    return runtime&&runtimeSource===source?createHtyfReadImageService({pluginId:source,plugin:runtime.imagePlugin,pluginBundle:runtime.bundle,roots}):null;
  },[runtime,runtimeSource,source]);
  const homeRuntime=retainedHome?.runtime??(runtimeSource===source?runtime:null);
  const homeSource=retainedHome?.source??source;
  const homeImages=retainedHome?retainedHome.images:onlineImages;
  const images = useMemo(() => {
    if(offlineMode&&offlineComic&&screen==='reader')return createHtyfReadImageService({pluginId:offlineComic.source,probeIsAuthoritative:false,plugin:{call:async()=>knownJmSource(breezeStorage,offlineComic.source)||offlineComic.chapters.some(item=>item.jmDecoded===true),callImage:async()=>{throw new Error('离线模式禁止网络请求');}},roots:{download:`${jssdk.getDocumentDir()}/breeze/download`,cache:`${jssdk.getCachesDir()}/breeze/images`}});
    return onlineImages;
  },[offlineMode,offlineComic,screen,onlineImages]);
  useEffect(()=>{if(screen!=='reader'){streamSeed.current=null;streamPosition.current=null;}},[screen]);
  const openImagePreview=(uri:string)=>{if(uri&&!previewOpening.current){previewOpening.current=true;navigation.push('ImagePreview',{uri});}};
  const openReaderImage=(page:ReadPage)=>{const uri=readyImages.get(page);if(uri&&screenRef.current==='reader')openImagePreview(uri);};
  const imagePrefetch=useMemo(()=>screen==='reader'&&!offlineMode&&images?new ImagePrefetch(({page,chapterId},signal)=>images.get({...pageImageRequest(page,comic.id,chapterId),signal})):null,[screen,offlineMode,images,comic.id]);
  useEffect(()=>()=>imagePrefetch?.dispose(),[imagePrefetch]);
  useEffect(()=>{boundaryGate.current=false;boundaryFailed.current=false;},[chapterIndex,snapshot]);
  const followCheckController=useRef<AbortController|null>(null);
  useEffect(()=>()=>{followCheckController.current?.abort();},[]);
  const openPluginLogin=(origin:LoginOrigin)=>{if(pluginLoginOpen.current)return;pluginLoginOpen.current=true;loginOrigin.current=origin;navigation.push('PluginLogin');};
  const run = useCallback(async (task: (current: () => boolean) => Promise<void>) => {
    followCheckController.current?.abort();followCheckController.current=null;
    const id = ++operation.current; setBusy(true); setError('');
    try {await task(() => id === operation.current);} catch (e) {if (id === operation.current) {if(boundaryGate.current)boundaryFailed.current=true;setError(message(e));if(e instanceof PluginUnauthorizedError){const state=navigation.getState(),name=state.routes[state.index]?.name;openPluginLogin(pluginLoginOrigin(name,screen));}}}
    finally {if(id === operation.current){boundaryGate.current=false;setBusy(false);}}
  }, [screen,navigation]);
  const searchListRef=useRef<FlatList>(null);
  const searchResultScroll=useRef(new SearchResultScroll());
  const [searchActionsVisible,setSearchActionsVisible]=useState(true);
  useEffect(()=>{if(!results){searchResultScroll.current.reset();setSearchActionsVisible(true);}},[!!results]);
  const bookmarkReveal=useRef(new SearchBookmarkReveal(()=>searchListRef.current));
  useEffect(()=>{if(screen!=='search'||!bookmarkHighlight||!results){bookmarkReveal.current.cancel();return;}const index=visibleSearchItems.findIndex(item=>searchResultItemKey(item)===bookmarkHighlight);if(index<0)return;const frame=requestAnimationFrame(()=>bookmarkReveal.current.start(index,comicColumns));return()=>{cancelAnimationFrame(frame);bookmarkReveal.current.cancel();};
  // 仅书签定位时执行一次，追加分页不改变用户当前位置。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[bookmarkHighlight,screen,comicColumns,detailLayout]);
  const savedSearchEvent=useRef<SearchAttempt|null>(null);
  const performSearch=(plugin:Runtime['plugin'],attempt:SearchAttempt,mode:'reset'|'more'=attempt.page===1||attempt.jump?'reset':'more')=>{if(mode==='reset'&&!attempt.jump)savedSearchEvent.current={...attempt,extern:{...attempt.extern}};setFailedSearch(null);setSearchMoreFailed(false);setSearchPending(true);const request={};searchRequest.current=request;void run(async current=>{
    try{const next=await searchOnlineComics(plugin,{keyword:attempt.query,page:attempt.page,isSearchAggregate:false,extern:attempt.extern});if(current()){savedSearchEvent.current={page:next.paging.page,jump:false,query:attempt.query,extern:{...next.extern}};setResults(old=>mode==='reset'||!old?next:{...next,items:[...old.items,...next.items]});}}
    catch(error){if(current()){if(mode==='reset'||!results?.items.length){setResults(null);setFailedSearch(attempt);}else setSearchMoreFailed(true);}throw error;}
    finally{if(searchRequest.current===request){searchRequest.current=null;if(current())setSearchPending(false);}}
  });};
  const subscriptions=useSearchSubscriptions({
    storage:breezeStorage,revision:syncRevision,enabled:showSubscriptions&&screen==='search'&&topRoute==='SearchFlow',
    source,keyword:lastSearch.current,extern:searchExtern.current,results,words:maskedKeywords,
    plugin:runtimeSource===source?runtime?.plugin??null:null,dark:darkTheme,english:locale==='en_US',
    notify:title=>{void jssdk.showToast({title,type:'success'});},fail:setError,run,
  });
  const englishSubscriptions=locale==='en_US';
  const subscriptionUnread=showSubscriptions?subscriptions.items.filter(item=>item.hasUpdate).length:0;
  const [subscriptionsTab,setSubscriptionsTab]=useState(false);
  const [openingSubscription,setOpeningSubscription]=useState<SearchSubscription|null>(null);
  const openSubscription=(item:SearchSubscription)=>{
    if(!pluginRegistry.get(item.source)?.enabled){setError(englishSubscriptions?'Source unavailable':'该图源当前不可用');return;}
    if(item.source!==source&&!selectSource(item.source,true)){setError('图源正在切换，请稍后重试');return;}
    const id=++searchFlowSequence.current;
    searchFlowNavigation.open(navigation,id,()=>{
      pendingSearchFlow.current=id;
      setOpeningSubscription(item);setSearchOrigin('subscriptions');setSearchResultFromInput(false);
      setHomeSearchInput(false);setSingleSearchInput(false);setBookmarkPicking(false);setBookmarkHighlight(null);
      setResults(null);setFailedSearch(null);setSearchPending(true);setError('');setScreen('search');
    },'follows');
  };
  useEffect(()=>{
    if(!openingSubscription||screen!=='search'||topRoute!=='SearchFlow'||openingSubscription.source!==source)return;
    if(!runtime||runtimeSource!==source){
      if(sourceError&&!sourceLoading){setSearchPending(false);setError(sourceError);setOpeningSubscription(null);}
      return;
    }
    const {keyword:value,extern}=openingSubscription;
    setOpeningSubscription(null);setKeyword(value);lastSearch.current=value;searchExtern.current={...extern};
    setSearchOrigin('subscriptions');setSearchResultFromInput(false);
    performSearch(runtime.plugin,makeSearchAttempt(1,false,value,extern));
  },[openingSubscription,source,screen,topRoute,runtime,runtimeSource,sourceError,sourceLoading]);
  const startupRunning=useRef(false);
  const runCheck=(check:(signal:AbortSignal,current:()=>boolean)=>Promise<void>)=>{
    if(startupRunning.current||busy)return;
    void run(async current=>{
      const controller=new AbortController();
      followCheckController.current=controller;
      try{await check(controller.signal,()=>current()&&!controller.signal.aborted);}
      finally{if(followCheckController.current===controller)followCheckController.current=null;}
    });
  };
  const inspectSubscriptions=async(items:SearchSubscription[],signal:AbortSignal,current:()=>boolean,background=false)=>{
    const store=subscriptions.store;
    if(!store||!items.length)return;
      const valid=()=>current()&&!signal.aborted&&readShowSubscriptions(breezeStorage);
      let updated=0,failed=0;
      for(const item of items){
          if(!valid())return;
          if(store.get(item.uniqueKey)!==item)continue;
          const installed=pluginRegistry.get(item.source);
          let outcome;
          try{
            if(!installed?.enabled)continue;
            outcome=await withFollowRuntime(signal,signal=>openHtyfComicPlugin(item.source,installed.bundle,signal),
              opened=>new SubscriptionClient(opened.plugin,valid).check(item,maskedKeywords));
          }catch{outcome=checkSubscription(item,null,null,new Date().toISOString());}
          if(!valid()||!outcome)return;
          if(!store.replace(item,outcome.subscription))continue;
          if(outcome.newlyUpdated)updated++;
          if(outcome.subscription.lastCheckFailed)failed++;
          subscriptions.refresh();
        }
        if(!valid())return;
        if(!background&&failed)setError(englishSubscriptions?failed+' checks failed':failed+' 项检测失败');
        if(updated||(!background&&!failed))void jssdk.showToast({title:updated?englishSubscriptions?updated+' subscriptions updated':updated+' 项订阅有更新':englishSubscriptions?'No new updates':'已检测，暂无更新',type:'success'});

  };
  const checkSubscriptions=(items:SearchSubscription[])=>runCheck((signal,current)=>inspectSubscriptions(items,signal,current));
  const removeSubscription=(item:SearchSubscription)=>confirmDialog({
    title:englishSubscriptions?'Unsubscribe':'删除订阅',description:englishSubscriptions?'Unsubscribe from “'+(item.keyword||item.lastFirstComicTitle)+'”?':'确定不再订阅「'+(item.keyword||item.lastFirstComicTitle)+'」吗？',
    confirmText:englishSubscriptions?'Unsubscribe':'取消订阅',cancelText:englishSubscriptions?'Cancel':'取消',
    onConfirm:()=>{try{subscriptions.store?.remove(item);subscriptions.refresh();}catch(e){setError(message(e));}},
  });
  const startBookmarkReplay=(bookmark:SearchBookmark,plugin:Runtime['plugin'])=>{
    setKeyword(bookmark.keyword);lastSearch.current=bookmark.keyword;searchExtern.current={...bookmark.extern};setSearchOrigin('bookmarks');setSearchResultFromInput(false);setHomeSearchInput(false);setResults(null);setFailedSearch(null);setSearchPending(true);setScreen('search');if(bookmarkRoute.willReplay())navigation.goBack();
    void run(async current=>{try{
      const outcome=await replaySearchBookmark(bookmark,bookmarkProbePages,async request=>{const result=await searchOnlineComics(plugin,request);return {...result,items:filterMaskedComics(result.items,maskedKeywords)};},current);
      if(outcome.kind==='cancelled'||!current())return;
      setResults(outcome.result);searchExtern.current={...outcome.result.extern};savedSearchEvent.current={page:outcome.result.paging.page,jump:false,query:bookmark.keyword,extern:{...outcome.result.extern}};
      if(outcome.kind==='found')setBookmarkHighlight(searchResultItemKey(outcome.result.items[outcome.index]));else setError('未找到书签中的漫画');
    }catch(error){if(current())openSearchBookmarks(false);throw error;}finally{if(current())setSearchPending(false);}});
  };
  useEffect(()=>{if(!pendingBookmark||!runtime||runtimeSource!==source||pendingBookmark.source!==source||pendingBookmarkRef.current!==pendingBookmark)return;pendingBookmarkRef.current=null;setPendingBookmark(null);startBookmarkReplay(pendingBookmark,runtime.plugin);
  // 图源运行时就绪后只消费一次。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[pendingBookmark,runtime,runtimeSource,source]);
  const openBookmark=(bookmark:SearchBookmark)=>{
    const available=!!pluginRegistry.get(bookmark.source)?.enabled;
    if(!available){setError('该图源当前不可用');return;}
    if(bookmark.source===source){if(!runtime||runtimeSource!==source){setError('图源正在加载，请稍后重试');return;}startBookmarkReplay(bookmark,runtime.plugin);return;}
    if(!selectSource(bookmark.source,true)){setError('图源正在切换，请稍后重试');return;}
    pendingBookmarkRef.current=bookmark;setPendingBookmark(bookmark);
  };
  const savePickedBookmark=()=>{
    const picked=visibleSearchItems.find(item=>searchResultItemKey(item)===pickedBookmarkId);
    if(!picked||!results){setError('请选择要记录的漫画');return;}
    try{searchBookmarkStore.add({source,keyword:lastSearch.current,extern:results.extern,anchorComicId:picked.id,anchorTitle:picked.title,anchorCover:object(picked.data.cover),anchorPage:picked.page,anchorIndex:visibleSearchItems.filter(item=>item.page===picked.page).findIndex(item=>searchResultItemKey(item)===pickedBookmarkId)});setBookmarks(searchBookmarkStore.list());setBookmarkPicking(false);setPickedBookmarkId(null);void jssdk.showToast({title:'已添加搜索书签',type:'success'});}catch(error){setError(message(error));}
  };
  const search=(page=1,jump=false,retry?:SearchAttempt)=>{if(!runtime||runtimeSource!==source||!sourceGate.current.accepts(runtimeSource)||((page>1||jump)&&searchRequest.current))return;const previousExtern=results?.extern;if(page===1&&!jump&&!retry){if(!results&&!failedSearch)setSearchResultFromInput(true);lastSearch.current=keyword;rememberSearch(keyword,false);}const mode=retry||jump||page===1?'reset':'more';const requested=makeSearchAttempt(page,jump,lastSearch.current,searchExtern.current,previousExtern);const attempt=retry?makeSearchRetry(savedSearchEvent.current,retry):searchMoreFailed&&mode==='more'?makeSearchRetry(savedSearchEvent.current,requested,false):requested;if(mode==='reset')setResults(null);performSearch(runtime.plugin,attempt,mode);};
  useEffect(()=>{if(!pendingAggregateSearch||!runtime||runtimeSource!==source||pendingAggregateSearch.source!==source)return;const pending=pendingAggregateRef.current.take(source);if(!pending)return;setPendingAggregateSearch(null);setKeyword(pending.keyword);lastSearch.current=pending.keyword;searchExtern.current=pending.extern;setSearchOrigin('aggregate');setSearchResultFromInput(false);rememberSearch(pending.keyword,false);setResults(null);setFailedSearch(null);setScreen('search');if(!aggregateResultOpen.current){aggregateResultOpen.current=true;navigation.push('AggregateResult');}performSearch(runtime.plugin,makeSearchAttempt(1,false,pending.keyword,pending.extern));
  // 仅在所选图源运行时就绪后消费。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[runtime,runtimeSource,source,pendingAggregateSearch]);
  const openDetail = (id: string, title: string, origin: DetailOrigin = 'search',extern:Record<string,unknown> = {},collectionTargetId?:string,parent?:DetailReturnState) => {if (!runtime || runtimeSource!==source||!sourceGate.current.accepts(runtimeSource)) return;void run(async current => {
    const next = await getOnlineComicDetail(runtime.plugin,id,extern); if (!current()) return;if(parent)recommendationBack.current.push(parent);detailRestore.cancel();if(detailRestoreTimer.current)clearTimeout(detailRestoreTimer.current); const canonical=String(object(next.normal.comicInfo).id ?? '').trim() || id;detailOffsets.current.delete(JSON.stringify([source,canonical])); chapterCache.current.clear();setDescriptionExpanded(false);setDetailReversed(breezeStorage.getString('bookshelf:reverseChapters')==='true');setCollapsedDetailGroups(new Set());setComic({id:canonical,title});setDownloadProgress('');setDetailOrigin(origin);setDetailCollectionTarget(collectionTargetId);setDetail(next);setCloudFavorite(next.normal.isFavourite===true);setLiked(next.normal.isLiked===true);try{restoreStoredComicMetadata(historyStore,offlineLibrary,source,canonical,next.normal.comicInfo);}catch(e){setError(message(e));}setHistory(historyStore.get(source,canonical));setFavorite(!!favoriteStore.get(source,canonical));try{const latest=next.chapters.reduce<OnlineChapter|null>((best,item)=>!best||item.order>best.order?item:best,null);followStore.confirmOnline(source,canonical,next.chapters.length,latest?.name??'');setFollowing(!!followStore.get(source,canonical));}catch(e){setFollowing(false);setError(message(e));}setScreen('detail');detailNavigation.open(navigation,detailDepthForNavigation(recommendationBack.current.length,detailSearchBack.current.length,offlineSearchParent.current!==null));
  });};
  useEffect(()=>{if(!runtime||runtimeSource!==source)return;const pending=pendingOpen.current.take(source);if(!pending)return;setWaitingOpen(false);setScreen(detailOriginScreen(pending.origin));openDetail(pending.comicId,pending.title,pending.origin);
  // 只在目标图源运行时就绪后消费一次待打开记录。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[runtime,runtimeSource,source]);
  const chapterCacheKey=(comicId:string,chapter:OnlineChapter)=>JSON.stringify([comicId,chapter.id,chapter.order,chapter.requestId,chapter.storageId,chapter.extern]);
  const chapterPrefetchStatus=(index:number):ChapterPrefetchStatus=>{const chapter=detail?.chapters[index];return !offlineMode&&runtimeSource===source&&chapter?chapterCache.current.status(chapterCacheKey(comic.id,chapter)):'hidden';};
  const fetchChapter=(plugin:Runtime['plugin'],comicId:string,chapters:OnlineChapter[],index:number)=>{
    const chapter=chapters[index],key=chapterCacheKey(comicId,chapter);
    return chapterCache.current.get(key,()=>fetchHtyfReadSnapshot(plugin,{comicId,order:chapter.order,chapters,selectedChapterId:chapter.id,requestId:'',logicalKey:'',storageChapterId:'',chapterExtern:{}}));
  };
  const showReader=()=>{setScreen('reader');if(readerNavigation.open(navigation))setMenuVisible(true);};
  const openChapter = (index: number, chapters: OnlineChapter[] = detail?.chapters ?? [], savedPage = 2, requestFallback = false) => {if (!runtime || runtimeSource!==source||!sourceGate.current.accepts(runtimeSource)||!chapters[index]) return false;void run(async current => {
    const record=offlineLibrary.get(source,comic.id),localIndex=findDownloadedChapterForReading(record,chapters[index],knownJmSource(breezeStorage,source),requestFallback);
    if(record&&localIndex>=0){offlineReturnScreen.current='detail';setOfflineComic(record);openLocalChapter(record,localIndex,savedPage);return;}
    const next=await fetchChapter(runtime.plugin,comic.id,chapters,index);
    if (!current()) return;if(!next.docs.length)throw new Error('章节没有图片，请重试');readerEvents.advance(); setOfflineMode(false);setReaderTransition(false);setDownloadProgress('');streamSeed.current=null;streamPosition.current=null;setStreamEpoch(value=>value+1);setChapterIndex(index);const initial=chapterEntryPage(savedPage,next.docs.length);currentReaderPage.current=initial;setResumePage(initial);setSnapshot(next);showReader();
  });return true;};
  useEffect(()=>{
    if(screen!=='reader'||offlineMode||!snapshot||!runtime||runtimeSource!==source||!detail||!detail.chapters[chapterIndex+1])return;
    let active=true;
    // 按顺序预取后续章节，失败不打断当前阅读；切章后不再开始旧任务。
    void (async()=>{for(let i=1;i<=preload.chapters&&active;i++){const index=chapterIndex+i;if(!detail.chapters[index])break;try{await fetchChapter(runtime.plugin,comic.id,detail.chapters,index);}catch{/* 实际进入时重试。 */}}})();
    return()=>{active=false;};
  // 仅在章节、漫画、数量或运行时变化后预取。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[screen,offlineMode,snapshot,runtime,runtimeSource,source,detail,chapterIndex,comic.id,preload.chapters]);
  useEffect(()=>{
    if(!imagePrefetch||!detail)return;
    const position=streamPosition.current;
    imagePrefetch.schedule(position?nextStreamPrefetchPages(position,doublePage,leadingBlank,preload.images,detail.chapters):[]);
  // 阅读流槽位或已加载章节变化后更新图片预取队列。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[imagePrefetch,detail,streamRevision,doublePage,leadingBlank,preload.images]);
  const openLocalChapter=(record:OfflineComic,index:number,savedPage=2)=>{const item=record.chapters[index];if(!item)return false;
    if(!item.snapshot.docs.length){void jssdk.showToast({title:locale==='en_US'?'Empty chapter':'该章节没有图片',type:'error'});return false;}
    if(record.chapters.some(c=>!c.snapshot.docs.length)){const chapters=record.chapters.filter(c=>c.snapshot.docs.length);index=chapters.indexOf(item);setOfflineComic({...record,chapters});}
    if(needsImageRefresh(record.source,item.imageRevision,knownJmSource(breezeStorage,record.source),item.jmDecoded,item.imageKind)){setError('该章节使用旧版图片处理，请联网重新下载');return false;}readerEvents.advance();setOfflineMode(true);setReaderTransition(false);setDownloadProgress('');streamSeed.current=null;streamPosition.current=null;setStreamEpoch(value=>value+1);setChapterIndex(index);const initial=chapterEntryPage(savedPage,item.snapshot.docs.length);currentReaderPage.current=initial;setResumePage(initial);setSnapshot(offlineChapterSnapshot(item,record.source));showReader();return true;};
  const openOfflineChapter=(index:number,savedPage=2)=>{if(!offlineComic)return false;if(screen==='offlineDetail')offlineReturnScreen.current='offlineDetail';return openLocalChapter(offlineComic,index,savedPage);};
  const loginSessionId=useNavigationState(state=>{
    const route=state.routes[state.index];
    return route?.name==='PluginLogin'?(route.params as {sessionId?:number}|undefined)?.sessionId:undefined;
  });
  const loginPlugin=settingsLogins.resolve(loginSessionId,runtime?.plugin??null);
  const refreshCaptcha = useCallback(async (bundle: LoginBundle, key: string, current: () => boolean = () => true) => {
    if (!loginPlugin) return;const field=bundle.fields.find(f=>f.key===key);if(!field)return;
    const value=await fetchLoginCaptcha(loginPlugin,field);if(!current()) return;setCaptchas(old=>({...old,[key]:value}));setLoginValues(old=>({...old,[key]:''}));
  },[loginPlugin]);
  const performLogin=()=>{if(!loginPlugin||!login)return;void run(async current=>{
    const values={...loginValues};
    for(const field of login.fields){const sliderField=field.kind==='slider-captcha'&&!!field.sliderCreateFnPath&&!!field.sliderVerifyFnPath;if(!sliderField&&field.required&&!(values[field.key]??'').trim())throw new Error(`${field.label}不能为空`);}
    for(const field of login.fields){if(field.kind!=='slider-captcha'||!field.sliderCreateFnPath||!field.sliderVerifyFnPath)continue;const pass=await new Promise<string|null>(resolve=>{const pending={field,values:{...values},resolve};sliderRef.current=pending;setSlider(pending);});if(!pass||!current())return;values[field.key]=pass;}
    try{await submitLogin(loginPlugin,login,values);if(current()){if(loginSessionId!==undefined){settingsLogins.finish(loginSessionId);navigation.goBack();return;}finishPluginLogin(loginOrigin.current,{home:()=>homeRef.current?.retryFailed(),cloud:()=>cloudFavoriteRef.current?.retryFailed(),detailList:()=>detailSceneRefs.current.get(activeDetailList.current)?.retryFailed(),discoverList:()=>discoverListRef.current?.retryFailed(),back:()=>navigation.goBack(),settings:()=>void run(async valid=>{const settings=await loadPluginSettings(loginPlugin);if(valid())setPluginSettings(settings);})});}}
    catch(error){for(const field of login.fields)if(field.kind==='captcha-image'&&field.captchaFetchFnPath){try{await refreshCaptcha(login,field.key,current);}catch{/* 保留登录失败原因。 */}}throw error;}
  });};
  useEffect(() => {
    if(topRoute!=='PluginLogin'||!loginPlugin)return;
    pluginLoginOpen.current=true;setLogin(null);setLoginValues({});setCaptchas({});
    void run(async current=>{const bundle=await getLoginBundle(loginPlugin);if(!current()) return;setLogin(bundle);setLoginValues(bundle.values);for(const field of bundle.fields) if(field.kind==='captcha-image'&&field.captchaFetchFnPath) await refreshCaptcha(bundle,field.key,current);});
  // 登录页进入时加载配置；run 随页面变化而变化，不能作为触发条件。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[topRoute,loginPlugin,refreshCaptcha,loginSessionId]);
  const restoreDetail=(saved:DetailReturnState)=>{const key=JSON.stringify([source,saved.comic.id]);detailOffsets.current.set(key,saved.scrollOffset);detailRestore.begin(key,saved.scrollOffset);detailDimensions.current={viewport:0,content:0};if(detailRestoreTimer.current)clearTimeout(detailRestoreTimer.current);detailRestoreTimer.current=setTimeout(()=>{const {viewport,content}=detailDimensions.current,target=detailRestore.fallback(key,viewport,content);if(target!==null){detailOffsets.current.set(key,target);detailListRef.current?.getScrollResponder()?.scrollTo({y:target,animated:false});}},1500);chapterCache.current.clear();setDetail(saved.detail);setComic(saved.comic);setDetailOrigin(saved.origin);setDetailCollectionTarget(saved.target);setHistory(saved.history);setFavorite(saved.favorite);try{setFollowing(!!followStore.get(source,saved.comic.id));}catch(e){setFollowing(false);setError(message(e));}setCloudFavorite(saved.cloudFavorite);setLiked(saved.liked);setDetailReversed(saved.reversed);setDescriptionExpanded(saved.descriptionExpanded);setCollapsedDetailGroups(saved.collapsed);setKeyword(saved.keyword);lastSearch.current=saved.lastSearch;searchExtern.current=saved.extern;setResults(saved.results);setSearchOrigin(saved.searchOrigin);setSearchResultFromInput(saved.searchResultFromInput);setHomeSearchInput(saved.homeSearchInput);setSingleSearchInput(saved.singleSearchInput);homeSearchAutoFocus.current=false;singleSearchAutoFocus.current=false;setScreen('detail');};
  function restoreOfflineDetail(record:OfflineComic){
    const current=offlineLibrary.get(record.source,record.comicId);
    if(!current){setDownloads(offlineLibrary.list());setDownloadPath([]);setScreenWithNavigation('downloads');return;}
    setOfflineComic(current);setComic({id:current.comicId,title:current.title});setHistory(historyStore.get(current.source,current.comicId));setScreen('offlineDetail');
  }
  function setScreenWithNavigation(target:Screen){setScreen(target);const tab=tabTargetForScreen(target);if(tab){mainTabBridge.jump(tab.main);if(tab.shelf)shelfTabBridge.jump(tab.shelf);}}
  const leaveReader=(target:Screen):boolean=>readerNavigation.leave(navigation,()=>{readerEvents.advance();operation.current++;setBusy(false);setError('');setScreenWithNavigation(target);});
  const leaveDetail=(prepare:()=>void)=>{if(!detailNavigation.leave(navigation,prepare))prepare();};
  const back = useCallback(() => {if(readerNavigation.queueBackIfTransitioning()||searchFlowNavigation.queueBackIfOpening()||detailListNavigation.queueBackIfWaiting())return;if(screen==='offlineDetail'&&offlineChapterList.current?.back())return;if(screen==='detail'&&selectingDownloads){setSelectingDownloads(false);setSelectedDownloadIds(new Set());return;}if(screen==='history'&&historySelection!==null){setHistorySelection(null);return;}if(bookmarkPicking){setBookmarkPicking(false);setPickedBookmarkId(null);return;}if(pendingBookmarkRef.current){pendingBookmarkRef.current=null;setPendingBookmark(null);openSearchBookmarks(false);return;}followCheckController.current?.abort();followCheckController.current=null;if(chapterPicker){setChapterPicker(false);return;}if(cancelLoginSlider(sliderRef)){setSlider(null);return;}const cancelledOpen=pendingOpen.current.cancel();if(cancelledOpen){setWaitingOpen(false);setError('');setScreen(detailOriginScreen(cancelledOpen.origin));return;}if(pendingAggregateRef.current.cancel()){setPendingAggregateSearch(null);setError('');setScreen(aggregateUnderlyingScreen.current);return;}if(pendingOfflineAction){operation.current++;pendingOfflineActionRef.current=null;setPendingOfflineAction(null);setBusy(false);setError('');restoreOfflineDetail(pendingOfflineAction.record);return;}if(screen==='favorites'&&favoritePath.length){setFavoritePath(favoritePath.slice(0,-1));return;}if(screen==='downloads'&&downloadPath.length){setDownloadPath(downloadPath.slice(0,-1));return;}if(screen==='home'&&homeRef.current?.back())return;if(screen==='cloudFavorites'&&cloudFavoriteRef.current?.back())return;if(screen==='reader'){leaveReader(offlineMode?offlineReturnScreen.current:'detail');return;}operation.current++;setBusy(false);setError('');if(screen==='search'){searchRequest.current=null;setSearchPending(false);}if(screen==='detailList'&&detailLists.length){const entry=detailLists[detailLists.length-1],saved=entry.parent;const prepare=()=>{setDetailLists(previous=>previous.slice(0,-1));if('kind' in saved)restoreOfflineDetail(saved.record);else restoreDetail(saved);};if(!detailListNavigation.close(navigation,entry.id,prepare))prepare();return;}if(screen==='search'&&searchResultFromInput){searchRequest.current=null;setResults(null);setFailedSearch(null);setSearchMoreFailed(false);setSearchResultFromInput(false);return;}if(screen==='search'&&searchOrigin){if(searchOrigin==='subscriptions'){searchFlowNavigation.leave(navigation,()=>{pendingSearchFlow.current=null;setOpeningSubscription(null);setSearchOrigin(null);setSearchPending(false);setScreen(followsUnderlyingScreen.current);});return;}if(['home','cloudFavorites','discover','more'].includes(searchOrigin)){const target=searchOrigin as MainScreen;const prepare=()=>{searchFlowNavigation.cancel();pendingSearchFlow.current=null;setSingleSearchInput(false);if(target==='home'||target==='cloudFavorites'){setHomeSearchInput(false);aggregateHomeParent.current=null;}setSearchOrigin(null);setScreen(target);};if(pendingSearchFlow.current===null&&searchFlowNavigation.leave(navigation,prepare)!=='unavailable')return;prepare();return;}setSingleSearchInput(false);if(searchOrigin==='offlineDetail'&&offlineSearchParent.current){const parent=offlineSearchParent.current;const prepare=()=>{pendingSearchFlow.current=null;offlineSearchParent.current=null;setSearchOrigin(null);restoreOfflineDetail(parent);};if(shouldPopRestoredSearchFlow(searchFlowPresent,pendingSearchFlow.current)){if(searchFlowNavigation.leave(navigation,prepare)!=='unavailable')return;restoringSearchParent.current=true;}prepare();return;}if(searchOrigin==='detail'&&detailSearchBack.current.length){const prepare=()=>{pendingSearchFlow.current=null;const saved=detailSearchBack.current.pop()!;restoreDetail(saved);};if(shouldPopRestoredSearchFlow(searchFlowPresent,pendingSearchFlow.current)){if(searchFlowNavigation.leave(navigation,prepare)!=='unavailable')return;restoringSearchParent.current=true;}prepare();return;}setSearchOrigin(null);if(searchOrigin==='bookmarks')openSearchBookmarks(false);else if(searchOrigin==='aggregate'){if(aggregateResultOpen.current)navigation.goBack();else setScreen(aggregateUnderlyingScreen.current);}else setScreen(searchOrigin);return;}if(screen==='home'){setResults(null);setFailedSearch(null);setSearchMoreFailed(false);setSearchOrigin(null);setSearchResultFromInput(false);setHomeSearchInput(false);setSingleSearchInput(false);}if(screen==='detail'&&detailOrigin==='detail'&&recommendationBack.current.length){const parent=recommendationBack.current.pop()!;leaveDetail(()=>restoreDetail(parent));return;}if(screen==='detail'&&detailOrigin==='history')setHistoryEntries(historyStore.list());if(screen==='detail'&&detailOrigin==='favorites')setFavoriteEntries(favoriteStore.list());if(screen==='detail'&&detailOrigin==='follows')setFollowEntries(followStore.list());if(screen==='detail'||screen==='offlineDetail'){const target=screen==='offlineDetail'?offlineOrigin.current:detailOriginScreen(detailOrigin);
    if(screen==='offlineDetail'&&target==='history')setHistoryEntries(historyStore.list());
    if(screen==='offlineDetail'&&target==='favorites')setFavoriteEntries(favoriteStore.list());leaveDetail(()=>setScreenWithNavigation(target));return;}if(screen==='cloudFavorites'){if(cloudFavoriteOrigin==='home')navigateMainScreen('home');else openMainSearch(()=>setScreen('search'));return;}if(tabTargetForScreen(screen)){openMainSearch(()=>{if(!searchOrigin)setSearchOrigin(lastMainScreen.current);setScreen('search');});return;}setScreen('search');},[screen,detailOrigin,offlineMode,slider,chapterPicker,fullImage,searchOrigin,cloudFavoriteOrigin,detailLists,pendingOfflineAction,waitingOpen,pendingAggregateSearch,favoritePath,downloadPath,searchResultFromInput,homeSearchInput,source,aggregate,keyword,bookmarkPicking,historySelection,searchFlowPresent]);
  useEffect(()=>{const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{if(!isFocused||isOverlayOpen()||!shouldHandleReaderBack(screen,searchOrigin,!!pendingOfflineAction||waitingOpen||!!pendingAggregateSearch,searchResultFromInput))return false;
    if(mainFocused&&(screen==='favorites'||screen==='downloads')&&shelfBackAction.current){shelfBackAction.current();return true;}
    back();return true;});return()=>subscription.remove();},[back,isFocused,isOverlayOpen,mainFocused,screen,searchOrigin,pendingOfflineAction,waitingOpen,pendingAggregateSearch,searchResultFromInput]);
  const changeChapterCards=(value:boolean)=>{
    const applies=preferenceScope==='comic'||comicPreference.showChapterTransitionCard===undefined;
    if(applies&&showCards!==value){
      readerEvents.advance();
      streamSeed.current=streamPosition.current?remapStreamPosition(
        streamPosition.current,doublePage,doublePage,leadingBlank,leadingBlank,readerChapters,value
      ):null;
      setResumePage(currentReaderPage.current);
      if(!value)setReaderTransition(false);
    }
    if(preferenceScope==='comic')updateComicPreference({showChapterTransitionCard:value});
    else{
      breezeStorage.set('reader:showChapterTransitionCard',String(value));
      setGlobalShowCards(value);
    }
  };
  const changeReaderSetting=(key: 'mode' | 'double' | 'leadingBlank',value: ReadMode | boolean) => {readerEvents.advance();const affectsDouble=key==='double'&&(preferenceScope==='comic'||comicPreference.double===undefined)&&value!==doublePage;if(affectsDouble){streamSeed.current=streamPosition.current?mapStreamDoublePageToggle(streamPosition.current,value as boolean,leadingBlank,readerChapters):null;if(!streamSeed.current)currentReaderPage.current=pageAfterDoublePageToggle(currentReaderPage.current,doublePage,value as boolean,leadingBlank,snapshot?.docs.length??0);}else if(key!=='double'){
    const nextBlank=key==='leadingBlank'&&(preferenceScope==='comic'||comicPreference.leadingBlank===undefined)?value as boolean:leadingBlank;
    streamSeed.current=streamPosition.current?remapStreamPosition(streamPosition.current,doublePage,doublePage,leadingBlank,nextBlank,readerChapters):null;
  }setResumePage(currentReaderPage.current);if(preferenceScope==='comic'){updateComicPreference({[key]:value});return;}breezeStorage.set(`reader:${key}`,String(value));if(key==='mode')setReadMode(value as ReadMode);else if(key==='double')setDoublePage(value as boolean);else setLeadingBlank(value as boolean);};
  const openRecommended=(item:{source:string;id:string;title:string})=>{if(!detail)return;if(item.source&&item.source!==source){setError('该推荐漫画的图源当前不可用');return;}const parent:DetailReturnState={scrollOffset:detailOffsets.current.get(JSON.stringify([source,comic.id]))??0,detail,comic,origin:detailOrigin,target:detailCollectionTarget,history,favorite,cloudFavorite,liked,reversed:detailReversed,descriptionExpanded,collapsed:new Set(collapsedDetailGroups),keyword,lastSearch:lastSearch.current,extern:{...searchExtern.current},results,searchOrigin,searchResultFromInput,homeSearchInput,singleSearchInput};openDetail(item.id,item.title,'detail',{},undefined,parent);};
  const info=object(detail?.normal.comicInfo);
  const openOfflineRecord=(item:OfflineComic,origin:'downloads'|'history'|'favorites')=>{
    offlineOrigin.current=origin;
    setError('');setOfflineComic(item);setComic({id:item.comicId,title:item.title});
    setHistory(historyStore.get(item.source,item.comicId));
    setScreen('offlineDetail');detailNavigation.open(navigation,1);
  };
  const openStored=(item:{source:string;comicId:string;title:string},origin:DetailOrigin)=>{
    const entry=localComicEntry(item,(from,id)=>offlineLibrary.get(from,id));
    if(entry.kind==='missing'){setError(locale==='en_US'?'Local comic not found':'本地漫画记录不存在');return;}
    if(entry.kind==='offline'){
      openOfflineRecord(entry.record,origin==='favorites'||origin==='history'?origin:'downloads');
      return;
    }
    if(!pluginRegistry.get(item.source)?.enabled){setError('该图源当前不可用');return;}if(item.source===source){if(!runtime||runtimeSource!==source||!sourceGate.current.accepts(source)){setError(sourceLoading?'图源正在加载，请稍后重试':'该图源当前不可用');return;}openDetail(item.comicId,item.title,origin);}else{if(!selectSource(item.source)){setError('图源正在切换，请稍后重试');return;}pendingOpen.current.set({...item,origin});setWaitingOpen(true);}};
  const autoFollowOnFavorite=(favorited:boolean)=>{if(!detail||!favorited||!readAutoFollowOnCollect(breezeStorage))return;try{const latest=detail.chapters.reduce<OnlineChapter|null>((best,item)=>!best||item.order>best.order?item:best,null);const result=followOnCollection(followStore,true,true,{source,comicId:comic.id,title:String(info.title??comic.title),description:String(info.description??''),cover:object(info.cover),creator:object(info.creator),titleMeta:Array.isArray(info.titleMeta)?info.titleMeta:[],metadata:Array.isArray(info.metadata)?info.metadata:[],chapterCount:detail.chapters.length,latestTitle:latest?.name??''});if(result!=='skipped')setFollowing(true);}catch(error){setError(`收藏成功，自动追更失败：${message(error)}`);}};
  const favoriteInput=()=>({source,comicId:comic.id,title:String(info.title ?? comic.title),description:String(info.description ?? ''),cover:object(info.cover),creator:object(info.creator),titleMeta:Array.isArray(info.titleMeta)?info.titleMeta:[],metadata:Array.isArray(info.metadata)?info.metadata:[]});
  const afterNewFavorite=()=>{if(runtime&&detail&&readAutoCloudCollect(breezeStorage)&&!cloudFavorite){void run(async current=>{try{const result=await autoCloudOnLocalFavorite(true,false,()=>runFavoriteWorkflow({plugin:runtime.plugin,comicId:comic.id,currentFavorite:false,action:'add',targetId:detailCollectionTarget,allowLegacy:detail.normal.allowCollected===true,unsupportedReason:String(detail.normal.allowCollectedReason??''),prompt:input=>current()?new Promise(resolve=>setFavoritePrompt({id:++favoritePromptSeq.current,input,resolve})):Promise.resolve(null)}));if(!current()||!result)return;if(result.status==='completed'&&result.favorited!==null){setCloudFavorite(result.favorited);cloudFavoriteRef.current?.reload();}else if(result.status==='partial'&&result.message)setError(result.message);}catch(error){if(current())setError(`本地收藏成功，自动云收藏失败：${message(error)}`);}});}autoFollowOnFavorite(true);};
  const toggleFavorite=()=>{if(favorite){void confirmDialog({title:'取消本地收藏',description:`确定取消收藏《${String(info.title ?? comic.title)}》吗？`,confirmText:'取消收藏',cancelText:'返回',onConfirm:()=>{try{createHtyfFolderShelfStore().removeFavorite(source,comic.id);setFavorite(false);}catch(e){setError(message(e));}}});return;}try{favoriteStore.add(favoriteInput());setFavorite(true);afterNewFavorite();}catch(error){setError(message(error));}};
  const chooseFavoriteFolders=()=>{try{const store=createHtyfFolderShelfStore(),links=store.allLinks('favorite').filter(link=>link.comicUniqueKey===`${source.trim()}:${comic.id}`),initial=links.map(link=>link.folderSyncId);if(!initial.length)initial.push(null);setFavoriteFolders({store,initial});}catch(error){setError(message(error));}};
  const applyFavoriteFolders=(result:(string|null)[]|null)=>{const picker=favoriteFolders;setFavoriteFolders(null);if(!picker||result===null)return;if(!result.length){if(favorite)toggleFavorite();return;}try{const wasNew=picker.store.setFavoriteFolders(favoriteInput(),result);setFavorite(true);if(wasNew)afterNewFavorite();}catch(error){setError(message(error));}};
  const localDetail=screen==='offlineDetail'?offlineComic:null;
  const detailEn=locale==='en_US';
  const [exportingDetail,setExportingDetail]=useState(false);
  const localExportLock=useRef(false);
  const lastDetailRoute=useRef(topRoute);
  useEffect(()=>{
    const previous=lastDetailRoute.current;lastDetailRoute.current=topRoute;
    if(!localDetail||topRoute!=='Detail')return;
    try{
      setFollowing(!!followStore.get(localDetail.source,localDetail.comicId));
      if(previous==='ComicEdit'||previous==='Reader'){
        const latest=offlineLibrary.get(localDetail.source,localDetail.comicId);
        setDownloads(offlineLibrary.list());setDownloadVersion(v=>v+1);
        if(latest){setOfflineComic(latest);setComic({id:latest.comicId,title:latest.title});}
        else back();
      }
    }catch(error){setError(message(error));}
  },[topRoute,localDetail,syncRevision]);
  async function exportDetail(){
    if(!localDetail||localExportLock.current)return;
    localExportLock.current=true;setExportingDetail(true);
    try{
      const latest=offlineLibrary.get(localDetail.source,localDetail.comicId);
      if(!latest)throw Error('Missing download');
      const result=await saveComicExports([latest]);
      if(result.failed)throw Error('Export failed');
      if(result.saved)void jssdk.showToast({title:detailEn?'Comic exported':'漫画导出成功',type:'success'});
    }catch{void jssdk.showToast({title:detailEn?'Export failed':'漫画导出失败',type:'error'});}
    finally{localExportLock.current=false;setExportingDetail(false);}
  }
  const toggleFollow=()=>{
    if(!localDetail&&!detail)return;
    const owner=localDetail?.source??source,comicId=localDetail?.comicId??comic.id;
    const title=localDetail?.title??String(info.title??comic.title);
    const meta=localDetail?localDetail.comicMetadata:info;
    const chapters=localDetail?.chapters.map(entry=>entry.chapter)??detail?.chapters??[];
    try{
      if(followStore.get(owner,comicId)){
        void confirmDialog({title:detailEn?'Unfollow':'取消追更',description:detailEn?'Unfollow “'+title+'”?':'确定取消追更《'+title+'》吗？',confirmText:detailEn?'Unfollow':'取消追更',cancelText:detailEn?'Cancel':'返回',onConfirm:()=>{
          try{followStore.remove(owner,comicId);setFollowing(false);setFollowEntries(followStore.list());}catch(e){setError(message(e));}
        }});return;
      }
      const latest=chapters.reduce<OnlineChapter|null>((best,item)=>!best||item.order>best.order?item:best,null);
      followStore.add({source:owner,comicId,title,description:String(meta?.description??''),cover:object(meta?.cover),creator:object(meta?.creator),titleMeta:Array.isArray(meta?.titleMeta)?meta.titleMeta:[],metadata:Array.isArray(meta?.metadata)?meta.metadata:[],chapterCount:chapters.length,latestTitle:latest?.name??''});
      setFollowing(true);setFollowEntries(followStore.list());void jssdk.showToast({title:detailEn?'Following':'已追更',type:'success'});
    }catch(e){setError(message(e));}
  };
  const inspectFollows=async(items:FollowRecord[],signal:AbortSignal,current:()=>boolean,background=false)=>{let updated=0,failed=0;for(const item of items){if(!current())return;const installed=pluginRegistry.get(item.source);const available=!!installed?.enabled;if(!available)continue;const result=await detectFollowChapters({follow:item,current:()=>current()&&!signal.aborted,delay:ms=>new Promise(resolve=>setTimeout(resolve,ms)),fetch:async()=>{if(!available)throw new Error('该图源当前不可用');return withFollowRuntime(signal,signal=>installed?.enabled?openHtyfComicPlugin(item.source,installed.bundle,signal):openHtyfBuiltinPlugin(item.source,signal),async opened=>(await getOnlineComicDetail(opened.plugin,item.comicId)).chapters);}});if(!current()||signal.aborted||result===undefined)return;const recorded=followStore.recordCheckIfUnchanged(item,result,historyStore.get(item.source,item.comicId));if(!recorded.applied)continue;if(result===null)failed++;if(recorded.newUnread)updated++;setFollowEntries(followStore.list());}if(current()){if(updated)void jssdk.showToast({title:`${updated} 部漫画有更新`,type:'success'});else if(!background&&failed)setError(`${failed} 部漫画检查失败`);}};
  const checkFollows=(items:FollowRecord[])=>runCheck((signal,current)=>inspectFollows(items,signal,current));
  const startupTasks=useRef({inspectFollows,inspectSubscriptions});
  startupTasks.current={inspectFollows,inspectSubscriptions};
  useEffect(()=>{
    async function background(signal:AbortSignal,task:()=>Promise<void>){
      if(followCheckController.current||signal.aborted)return;
      startupRunning.current=true;
      try{await task();}finally{startupRunning.current=false;}
    }
    return scheduleStartupChecks({
      follow:signal=>background(signal,()=>startupTasks.current.inspectFollows(followStore.list(),signal,()=>!signal.aborted,true)),
      enabled:()=>readShowSubscriptions(breezeStorage),
      subscriptions:signal=>background(signal,()=>startupTasks.current.inspectSubscriptions(subscriptions.store?.list()??[],signal,()=>!signal.aborted,true)),
      report:failure=>console.warn('Breeze update check',message(failure)),
    });
  },[subscriptions.store]);
  const toggleLike=()=>{if(!runtime||!detail)return;if(detail.normal.allowLike!==true){setError(String(detail.normal.allowLikeReason||'该图源不支持点赞'));return;}void run(async current=>{const next=await toggleDetailLike(runtime.plugin,comic.id,liked);if(current())setLiked(next);});};
  const toggleCloudFavorite=()=>{if(!runtime||!detail)return;void run(async current=>{const result=await runFavoriteWorkflow({plugin:runtime.plugin,comicId:comic.id,currentFavorite:cloudFavorite,action:cloudFavorite?(detailCollectionTarget?'removeFromTarget':'removeAll'):'add',targetId:detailCollectionTarget,allowLegacy:detail.normal.allowCollected===true,unsupportedReason:String(detail.normal.allowCollectedReason??''),prompt:input=>current()?new Promise(resolve=>setFavoritePrompt({id:++favoritePromptSeq.current,input,resolve})):Promise.resolve(null)});if(!current())return;if(result.status==='completed'&&result.favorited!==null){setCloudFavorite(result.favorited);autoFollowOnFavorite(result.favorited);cloudFavoriteRef.current?.reload();}else if(result.message)setError(result.message);});};
  useEffect(()=>{if(screen!=='reader'){einkCounter.reset();einkFlash.stop();}},[screen,einkCounter,einkFlash.stop]);
  const refreshEink=()=>{if(einkSettings.enabled&&einkSettings.refreshMode!=='none'&&einkFlash.start(einkSettings.refreshMode,globalDisplay.einkDelayMs))einkCounter.resetCount();};
  const [historySampler]=useState(()=>new ReaderHistorySampler(
    (page,entered)=>{if(entered)markChapterRead(breezeStorage,page);setHistory(historyStore.save(page));},
    page=>{
      const stored=historyStore.get(page.source,page.comicId);
      return stored?.chapterId===page.chapterId&&stored.chapterOrder===page.chapterOrder&&stored.pageIndex===page.pageIndex;
    }
  ));
  useLayoutEffect(()=>{
    if(screen!=='reader')return;
    const sample=(force=false)=>{try{historySampler.sample(force);}catch(e){setError(message(e));}};
    const timer=setInterval(()=>{if(AppState.currentState==='active')sample();},500);
    const lifecycle=AppState.addEventListener('change',state=>{if(state!=='active')sample(true);});
    return ()=>{
      clearInterval(timer);lifecycle.remove();
      try{historySampler.stop();}catch(e){setError(message(e));}
    };
  },[screen,historySampler]);
  const savePage=(observation:StreamObservation,key:string,rolling:boolean)=>{if(!readerEvents.accepts(readerGeneration))return;if(einkCounter.observe(key,rolling,einkSettings))refreshEink();if(observation.kind==='transition'){setReaderTransition(true);return;}setReaderTransition(false);const {page:pageIndex,chapterIndex:index,snapshot:observed}=observation;currentReaderPage.current=pageIndex;const chapter=offlineMode?offlineComic?.chapters[index]?.chapter:detail?.chapters[index];if(!chapter)return;if(index!==chapterIndex){setChapterIndex(index);setSnapshot(observed);}historySampler.observe({source:offlineMode?offlineComic!.source:source,comicId:comic.id,title:offlineMode?offlineComic!.title:String(info.title ?? comic.title),...(!offlineMode?{description:String(info.description??''),cover:object(info.cover),creator:object(info.creator),titleMeta:Array.isArray(info.titleMeta)?info.titleMeta:[],metadata:Array.isArray(info.metadata)?info.metadata:[]}:(offlineComic?.comicMetadata??{})),chapterId:observed.epId,chapterTitle:observed.epName,chapterOrder:chapter.order,pageIndex});};
  const chapterCount=offlineMode?offlineComic?.chapters.length ?? 0:detail?.chapters.length ?? 0;
  const loadStreamChapter=async(index:number):Promise<StreamChapter|null>=>{
    if(offlineMode){const item=offlineComic?.chapters[index];if(!item)return null;if(needsImageRefresh(offlineComic!.source,item.imageRevision,knownJmSource(breezeStorage,offlineComic!.source),item.jmDecoded,item.imageKind))throw new Error('该章节需重新下载');return {index,snapshot:offlineChapterSnapshot(item,offlineComic!.source)};}
    if(!streamChapterAvailable({chapterExists:!!detail?.chapters[index],runtimeReady:!!runtime&&runtimeSource===source&&sourceGate.current.accepts(source)}))return null;if(!runtime||!detail)throw new Error('图源暂不可用，请稍后重试');const next=await fetchChapter(runtime.plugin,comic.id,detail.chapters,index);if(!next.docs.length)throw new Error('章节没有图片');return {index,snapshot:next};
  };
  const navigateChapter=(index:number,lastPage=false)=>{setChapterPicker(false);return offlineMode?openOfflineChapter(index,lastPage?-1:2):openChapter(index,detail?.chapters ?? [],lastPage?-1:2);};
  const confirmChapterJump=(direction:'previous'|'next')=>{const target=chapterIndex+(direction==='previous'?-1:1);if(busy||target<0||target>=chapterCount)return;const label=direction==='previous'?'上一章':'下一章';confirmDialog({title:'跳转',description:`是否要跳转到${label}？`,confirmText:'确定',cancelText:'取消',dismissOnBackdrop:false,fullScreen:true,bottomInset:readerSafeInsets.bottom,onConfirm:()=>navigateChapter(target)});};
  const navigateBoundary=(direction:'previous'|'next',automatic=false)=>{beginChapterBoundary({index:chapterIndex,count:chapterCount,direction,automatic,busy,gate:boundaryGate,failed:boundaryFailed,open:navigateChapter});};
  const readerChapters=useMemo(()=>offlineMode?offlineComic?.chapters.map(item=>item.chapter)??[]:detail?.chapters??[],[offlineMode,offlineComic?.chapters,detail?.chapters]);
  const slotCount=useMemo(()=>snapshot?(doublePage?buildDoublePageSlots(snapshot.docs.map(value=>({type:'image' as const,value})),leadingBlank).length:snapshot.docs.length):0,[snapshot,doublePage,leadingBlank]);
  const jumpToSlot=(slot:number)=>{if(!slotCount)return;readerEvents.advance();const target=Math.max(0,Math.min(slotCount-1,slot));streamSeed.current=streamPosition.current?seedChapterSlot(streamPosition.current,chapterIndex,target,doublePage,leadingBlank,readerChapters):null;const page=storedPageForSlot(target,doublePage,leadingBlank);currentReaderPage.current=page;setResumePage(page);setJumpEpoch(value=>value+1);};
  const saveOffline=()=>{if(!detail||!detail.chapters[chapterIndex])return;const task=taskFor(detail.chapters[chapterIndex]);if(task&&task.state!=='failed')cancelDownload(task);else downloadAll([detail.chapters[chapterIndex]]);};
  const deleteOfflineChapters=(chapters:OnlineChapter[],single:boolean)=>{
    if(!offlineComic||busy||!chapters.length)return;const record=offlineComic,ids=[...new Set(chapters.map(item=>item.id))];
    const execute=()=>{void run(async current=>{let failed=0,firstError='';for(const chapterId of ids){try{await deleteHtyfDownloadedChapter({source:record.source,comicId:record.comicId,chapterId,downloadRoot:`${jssdk.getDocumentDir()}/breeze/download`});}catch(error){failed++;if(!firstError)firstError=message(error);}}setDownloadVersion(value=>value+1);if(current()){const next=offlineLibrary.get(record.source,record.comicId);setOfflineComic(next);setDownloads(offlineLibrary.list());if(!next)setScreen('downloads');if(failed)setError(failed===1?firstError:`${failed} 章删除失败：${firstError}`);}});};
    const confirmLast=()=>{const current=offlineLibrary.get(record.source,record.comicId);if(single&&current&&current.chapters.length===1&&current.chapters[0].chapter.id===ids[0]){void confirmDialog({title:'删除下载',description:'这是最后一个已下载章节，删除后将同时移除整本下载记录。',confirmText:'删除',cancelText:'取消',onConfirm:execute});}else execute();};
    void confirmDialog({title:'删除下载章节',description:single?`确定删除《${record.title}》的「${chapters[0].name}」下载吗？`:ids.length===record.chapters.length?`确定删除《${record.title}》的全部下载吗？`:`确定删除选中的 ${ids.length} 个已下载章节吗？`,confirmText:'删除',cancelText:'取消',onConfirm:confirmLast});
  };
  const deleteDetailChapters=(chapters:OnlineChapter[],single:boolean)=>{
    if(!detail||busy)return;
    const permission=downloadPermission(detail.normal);if(!permission.allowed){setError(permission.reason);return;}
    const targetSource=source,targetComic=comic.id,title=String(info.title ?? comic.title),isJm=knownJmSource(breezeStorage,source);
    const record=offlineLibrary.get(targetSource,targetComic),ids=selectedDownloadedIds(record,chapters,isJm);
    if(!record||!ids.length){setError('请选择已下载的章节');return;}
    const all=ids.length===record.chapters.length;
    const execute=()=>{void run(async current=>{let failed=0,firstError='';for(const chapterId of ids){try{await deleteHtyfDownloadedChapter({source:targetSource,comicId:targetComic,chapterId,downloadRoot:`${jssdk.getDocumentDir()}/breeze/download`});}catch(error){failed++;if(!firstError)firstError=message(error);}}setDownloadVersion(value=>value+1);if(current()){setDownloadProgress('');if(!offlineLibrary.get(targetSource,targetComic)){setSelectingDownloads(false);setSelectedDownloadIds(new Set());}if(failed)setError(failed===1?firstError:`${failed} 章删除失败：${firstError}`);}});};
    const confirmLast=()=>{if(single&&all){void confirmDialog({title:'删除下载',description:'这是最后一个已下载章节，删除后将同时移除整本下载记录。',confirmText:'删除',cancelText:'取消',onConfirm:execute});}else execute();};
    void confirmDialog({title:'删除下载',description:single?`确定删除《${title}》的「${chapters[0].name}」下载吗？`:all?`确定删除《${title}》的全部下载吗？`:`确定删除选中的 ${ids.length} 个已下载章节吗？`,confirmText:'删除',cancelText:'取消',onConfirm:confirmLast});
  };
  const openAggregate=(query:string)=>{if(aggregateOpen.current)return;homeSearchAutoFocus.current=false;if(homeSearchInput&&!aggregateHomeParent.current)aggregateHomeParent.current={source};const extras=pluginRegistry.list().filter(item=>item.enabled).map(item=>({id:item.id,name:item.name,bundle:item.bundle}));aggregateUnderlyingScreen.current=screen;aggregateSearchParent.current=searchOrigin;aggregateOpen.current=true;setKeyword(query);rememberSearch(query,true);setAggregate({id:++aggregateSequence.current,keyword:query,extern:{...searchExtern.current},sources:extras});navigation.push('Aggregate');};
  const taskFor=(chapter:OnlineChapter)=>findChapterDownloadTask(downloadTasks,source,comic.id,chapter);
  const cancelDownload=(task:DownloadTask)=>{void confirmDialog({title:'取消下载任务',description:`确定取消「${task.chapter.name}」的下载任务吗？`,confirmText:'取消任务',cancelText:'返回',onConfirm:()=>{htyfDownloadQueue.cancel(task);}});};
  const downloadAll=(chapters:OnlineChapter[])=>{
    if(!runtime||runtimeSource!==source||!detail)return;
    const permission=downloadPermission(detail.normal);if(!permission.allowed){setError(permission.reason);return;}
    if(!chapters.length){setError('请选择章节');return;}
    // 已下载记录仍交给 worker 校验文件完整性，缺图时可从图源补回。
    let count=0;for(const chapter of chapters){const task=taskFor(chapter);if(task?.state==='failed'){if(htyfDownloadQueue.retry(task))count++;continue;}if(task)continue;count+=htyfDownloadQueue.enqueue([{source,comicId:comic.id,title:String(info.title ?? comic.title),comicMetadata:{description:String(info.description??''),cover:object(info.cover),creator:object(info.creator),titleMeta:Array.isArray(info.titleMeta)?info.titleMeta:[],metadata:Array.isArray(info.metadata)?info.metadata:[]},chapter}]);}
    setDownloadProgress(count?`已添加 ${count} 章`:'没有可添加的章节');setSelectingDownloads(false);setSelectedDownloadIds(new Set());
  };
  const startOnlineRead=()=>{if(detail?.chapters.length&&!busy)openChapter(resolveHistoryChapter(detail.chapters,history),detail.chapters,history?.pageIndex ?? 2,true);};
  const startOfflineRead=()=>{if(!offlineComic||busy)return;const available=offlineComic.chapters.filter(item=>item.snapshot.docs.length&&!needsImageRefresh(offlineComic.source,item.imageRevision,knownJmSource(breezeStorage,offlineComic.source),item.jmDecoded,item.imageKind));if(!available.length)return;const position=resolveOfflineHistory(available.map(item=>item.chapter),history);const index=offlineComic.chapters.indexOf(available[position.index]);openOfflineChapter(index,position.page);};
  const detailInfo=useMemo(()=>detailMetadata(info),[detail]);
  const copyDetailLabel=(value:string)=>{Clipboard.setString(value);void jssdk.showToast({title:'已复制',type:'success'});};
  const openDetailList=(tab:HomeTab,parent:DetailListParent)=>{const id=++detailListSequence.current;const prepare=()=>{setDetailLists(previous=>[...previous,{id,tab,parent}]);setScreen('detailList');};if(detailListNavigation.open(navigation,detailNavigation,id,prepare)==='unavailable')prepare();};
  const openDetailSearch=(prepare:()=>void)=>{if(detailNavigation.isLeaving())return;const id=++searchFlowSequence.current;const setup=()=>{pendingSearchFlow.current=id;prepare();};if(searchFlowNavigation.open(navigation,id,setup,'detail')==='unavailable')setup();};
  const runDetailAction=(action:Record<string,unknown>)=>{
    if(!detail||!runtime||runtimeSource!==source)return;
    const searchAction=detailSearchAction(action,source);
    if(searchAction){
      if(searchAction.source!==source){setError('暂不支持从详情切换图源搜索');return;}
      openDetailSearch(()=>{detailSearchBack.current.push({scrollOffset:detailOffsets.current.get(JSON.stringify([source,comic.id]))??0,detail,comic,origin:detailOrigin,target:detailCollectionTarget,history,favorite,cloudFavorite,liked,reversed:detailReversed,descriptionExpanded,collapsed:new Set(collapsedDetailGroups),keyword,lastSearch:lastSearch.current,extern:{...searchExtern.current},results,searchOrigin,searchResultFromInput,homeSearchInput,singleSearchInput});
      setKeyword(searchAction.keyword);lastSearch.current=searchAction.keyword;searchExtern.current={...searchAction.extern};setSearchOrigin('detail');setHomeSearchInput(false);setSearchResultFromInput(false);setResults(null);setFailedSearch(null);setScreen('search');rememberSearch(searchAction.keyword,false);
      performSearch(runtime.plugin,makeSearchAttempt(1,false,searchAction.keyword,searchAction.extern));});return;
    }
    const listAction=detailListAction(action,source);
    if(listAction){
      if(listAction.source!==source){setError('暂不支持从详情切换图源打开列表');return;}
      const tab=parseHomeTabs({data:{tabs:[{id:'detail-list',title:listAction.title,scene:listAction.scene}]}})[0];
      if(!tab?.request){setError('图源列表配置无效');return;}
      const parent:DetailReturnState={scrollOffset:detailOffsets.current.get(JSON.stringify([source,comic.id]))??0,detail,comic,origin:detailOrigin,target:detailCollectionTarget,history,favorite,cloudFavorite,liked,reversed:detailReversed,descriptionExpanded,collapsed:new Set(collapsedDetailGroups),keyword,lastSearch:lastSearch.current,extern:{...searchExtern.current},results,searchOrigin,searchResultFromInput,homeSearchInput,singleSearchInput};
      openDetailList(tab,parent);return;
    }
    const type=detailActionType(action);
    if(type==='openWeb'){const page=parseDiscoverWeb(object(action.payload));if(page){navigation.push('DiscoverWeb',page);}else if(String(object(action.payload).url??'').trim())setError('无效的网页链接');return;}
    if(type&&type!=='none')setError(`暂不支持操作：${type}`);
  };
  const runOfflineDetailAction=(record:OfflineComic,action:Record<string,unknown>)=>{
    const plan=planOfflineDetailAction(action,record.source,id=>{const installed=pluginRegistry.get(id);return !!installed?.enabled;});
    if(plan.kind==='none')return;
    if(plan.kind==='error'){setError(plan.message);return;}
    if(plan.kind==='web'){navigation.push('DiscoverWeb',plan.page);return;}
    const target=plan.source;
    if(target!==source){if(!selectSource(target)){setError('图源正在切换，请稍后重试');return;}setPendingOfflineAction({source:target,record,action});return;}
    if(!runtime||runtimeSource!==target||!sourceGate.current.accepts(target)){setError('该图源当前不可用');return;}
    if(plan.kind==='search'){
      openDetailSearch(()=>{offlineSearchParent.current=record;setKeyword(plan.keyword);lastSearch.current=plan.keyword;searchExtern.current={...plan.extern};setSearchOrigin('offlineDetail');setHomeSearchInput(false);setSearchResultFromInput(false);setResults(null);setFailedSearch(null);setScreen('search');rememberSearch(plan.keyword,false);
      performSearch(runtime.plugin,makeSearchAttempt(1,false,plan.keyword,plan.extern));});return;
    }
    const tab=parseHomeTabs({data:{tabs:[{id:'offline-detail-list',title:plan.title,scene:plan.scene}]}})[0];
    if(!tab?.request){setError('图源列表配置无效');return;}
    openDetailList(tab,{kind:'offline',record});
  };
  useEffect(()=>{
    if(!pendingOfflineAction||!runtime||runtimeSource!==source||pendingOfflineAction.source!==source)return;
    if(pendingOfflineActionRef.current!==pendingOfflineAction)return;pendingOfflineActionRef.current=null;setPendingOfflineAction(null);runOfflineDetailAction(pendingOfflineAction.record,pendingOfflineAction.action);
  // 仅在指定图源运行时就绪后执行一次。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[pendingOfflineAction,runtime,runtimeSource,source]);
  const detailGroups=useMemo(()=>detailChapterGroups(detail?.chapters??[],detailReversed),[detail,detailReversed]);
  const detailSections=useMemo(()=>detailChapterSections(detailGroups,collapsedDetailGroups),[detailGroups,collapsedDetailGroups]);
  const loadingPolicy=sourceLoadingPolicy(screen,busy,sourceLoading,!!pendingOfflineAction||waitingOpen||!!pendingAggregateSearch);
  const currentSourceName=sourceOptions.find(item=>item.id===source)?.name||source;
  useEffect(()=>{if(!sourceSelectorOpen||screen!=='home')return;let active=true;let controller:AbortController|null=null;setHomeSourcesLoading(true);setHomeSourceIds([]);
    void (async()=>{const found:string[]=[];for(const option of sourceOptions){if(!active)break;const installed=installedPlugins.find(item=>item.id===option.id),bundle=installed?.enabled?installed.bundle:getBuiltinBundle(option.id);if(!bundle)continue;let cached=homeCapabilityCache.current.get(option.id);if(!cached||cached.bundle!==bundle){try{controller=new AbortController();const currentController=controller,timer=setTimeout(()=>currentController.abort(),5000);try{cached={bundle,available:hasHomeCapability(await inspectHtyfPlugin(bundle,currentController.signal))};homeCapabilityCache.current.set(option.id,cached);}finally{clearTimeout(timer);}}catch{continue;}}if(cached.available){found.push(option.id);if(active)setHomeSourceIds([...found]);}}if(active)setHomeSourcesLoading(false);})();return()=>{active=false;controller?.abort();};
  // 选择器打开时读取注册表快照，变更脚本后重新检查。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[sourceSelectorOpen,screen,installedPlugins]);
  const showSearchResult=screen==='search'&&(!!results||!!failedSearch||searchResultFromInput||searchPending);
  const showHomeSearchInput=screen==='search'&&homeSearchInput&&!showSearchResult;
  const showSingleSearchInput=screen==='search'&&singleSearchInput&&!showSearchResult;
  const openSearchFilter=()=>{if(runtime&&runtimeSource===source&&!busy)void run(async current=>{const scheme=await loadAdvancedSearch(runtime.plugin,searchExtern.current);if(current())setAdvancedSearch(scheme);});};
  const editResultSearch=()=>{if(searchResultFromInput){back();return;}setHomeSearchInput(false);setSingleSearchInput(true);singleSearchAutoFocus.current=true;setKeyword(lastSearch.current);if(results)searchExtern.current={...results.extern};operation.current++;searchRequest.current=null;setSearchPending(false);setBusy(false);setError('');setResults(null);setFailedSearch(null);setSearchMoreFailed(false);};
  const startSingleInputSearch=(value:string)=>{if(!runtime||runtimeSource!==source||!sourceGate.current.accepts(source)||busy)return;singleSearchAutoFocus.current=false;setKeyword(value);lastSearch.current=value;rememberSearch(value,false);setSearchResultFromInput(true);setResults(null);setFailedSearch(null);performSearch(runtime.plugin,makeSearchAttempt(1,false,value,searchExtern.current));};
  const addExternalComic=async()=>{
    if(importingComic.current)return;
    importingComic.current=true;
    const en=locale==='en_US';
    try{
      const result=await importExternalComic(en,()=>{void jssdk.showToast({title:en?'Importing external comic':'开始导入外部漫画',type:'success'});});
      if(!result)return;
      setDownloads(offlineLibrary.list());setDownloadVersion(value=>value+1);
      const {title,chapters,images}=result;
      void jssdk.showToast({title:en?'Imported: '+title+' ('+chapters+' chapters / '+images+' pages)':'导入完成：'+title+'（'+chapters+' 章 / '+images+' 张图）',type:'success'});
    }catch(error){
      const reason=message(error);
      const title=reason==='Unsupported archive'?(en?'Unsupported archive format':'不支持该压缩包格式'):reason==='No comic images'?(en?'No comic images found':'压缩包内没有漫画图片'):reason==='Archive limit'?(en?'Too many files or nested archives':'文件数量或嵌套层数超出限制'):(en?'Import failed':'导入失败');
      void jssdk.showToast({title,type:'error'});
    }finally{importingComic.current=false;}
  };
  const importComic=async()=>{
    if(importingComic.current)return;importingComic.current=true;
    try{const downloadRoot=`${jssdk.getDocumentDir()}/breeze/download`;
      const result=await runComicImportFlow({pick:pickHtyfComicZip,stage:stageHtyfComicImport,readRecord:(source,comicId)=>breezeStorage.getString(`reader-download:v1:${JSON.stringify([source.trim(),comicId])}`)??null,confirm:title=>new Promise(resolve=>confirmDialog({title:'漫画已存在',description:`确定覆盖导入《${title}》吗？`,confirmText:'覆盖',cancelText:'取消',onConfirm:()=>resolve(true),onCancel:()=>resolve(false)})),write:(staged,expectedRecord)=>importHtyfStagedComic({staged,downloadRoot,expectedRecord,jmDecoded:knownJmSource(breezeStorage,staged.plan.source)}),onCleanupError:()=>setError('漫画导入临时文件清理失败')});
      if(result){setDownloads(offlineLibrary.list());setDownloadVersion(value=>value+1);void jssdk.showToast({title:`导入完成：${result.title}`,type:'success'});}
    }catch(error){setError(`导入失败：${message(error)}`);}finally{importingComic.current=false;}
  };
  // 页面离开设置栈后仍使用同一个图源运行时，避免把不可序列化对象放进路由参数。
  const openWebLogin=(config:WebLoginConfig,plugin:ComicPluginRuntime)=>{
    if(webLoginOpen.current)return;
    webLoginOpen.current=true;
    const sessionId=createWebLoginSession({config,plugin,onDispose:()=>{webLoginOpen.current=false;},onComplete:value=>{navigation.goBack();setPluginSettingMessage(value);void run(async current=>{const settings=await loadPluginSettings(plugin);if(current())setPluginSettings(settings);});}});
    navigation.push('PluginWebLogin',{sessionId,title:config.title||'网页登录'});
  };
  // 图源目录和管理页由根导航栈持有；离开时使异步结果失效。
  const cancelManagedOperation=()=>{operation.current++;setBusy(false);setError('');};
  const openPluginManager=()=>{if(pluginManagerOpen.current)return;pluginManagerOpen.current=true;setInstalledPlugins(pluginRegistry.list());setError('');navigation.push('PluginManager');};
  const openPluginSettings=()=>{if(pluginSettingsOpen.current||!runtime)return;pluginSettingsOpen.current=true;setPluginSettings(null);setPluginSettingMessage('');navigation.push('PluginSettings');void run(async current=>{const settings=await loadPluginSettings(runtime.plugin);if(current())setPluginSettings(settings);});};
  const openPluginCloud=()=>{if(pluginCloudOpen.current)return;pluginCloudOpen.current=true;setError('');setCloudMessage('');setInstalledPlugins(pluginRegistry.list());navigation.push('PluginCloud');};
  const closePluginRoutes=()=>closePluginManagementRoutes(navigation);
  // 书签重放暂时返回搜索，只有用户真正退出书签页时才清理搜索状态。
  const openSearchBookmarks=(resetFilter:boolean)=>{if(!bookmarkRoute.willOpen(resetFilter?searchOrigin:undefined,resetFilter?screen:undefined))return;setBookmarks(searchBookmarkStore.list());if(resetFilter){setBookmarkSources([]);setBookmarkAscending(false);}navigation.push('Bookmarks');};
  const openFollows=()=>{if(followsOpen.current)return;try{setFollowEntries(followStore.list());followsUnderlyingScreen.current=screen;followsOpen.current=true;setError('');navigation.push('Follows');}catch(error){setError(message(error));}};
  const openMainSearch=(prepare:()=>void)=>{const id=++searchFlowSequence.current;const setup=()=>{pendingSearchFlow.current=id;prepare();};if(searchFlowNavigation.open(navigation,id,setup)==='unavailable')setup();};
  const showDiscoverPluginSearch=()=>openMainSearch(()=>{setKeyword('');lastSearch.current='';searchExtern.current={};setResults(null);setFailedSearch(null);setSearchResultFromInput(false);setHomeSearchInput(false);singleSearchAutoFocus.current=true;setSingleSearchInput(true);setSearchOrigin('discover');setScreen('search');});
  const executeDiscoverPluginAction=(request:PendingDiscoverAction,ready:Runtime)=>{
    if(request.kind==='search'){showDiscoverPluginSearch();return;}
    if(request.kind==='settings'){openPluginSettings();return;}
    const action=request.action??{},type=String(action.type??'').trim(),payload=object(action.payload);
    if(type==='openSearch'){const {keyword:value,extern}=discoverSearchPayload(payload);openMainSearch(()=>{setKeyword(value);lastSearch.current=value;rememberSearch(value,false);searchExtern.current=extern;setSearchOrigin('discover');setHomeSearchInput(false);setSingleSearchInput(false);setSearchResultFromInput(false);setResults(null);setFailedSearch(null);setScreen('search');performSearch(ready.plugin,makeSearchAttempt(1,false,value,extern));});return;}
    if(type==='openComicInfo'){const id=String(payload.comicId??'').trim();if(id)openDetail(id,String(payload.title??''),'discover',object(payload.extern));return;}
    if(type==='openPluginFunction'){const id=String(payload.id??'').trim();if(!id)return;if(String(payload.presentation??'').trim()==='dialog'){setDiscoverDialogs(old=>[...old,{key:++discoverDialogSequence.current,id,title:String(payload.title??'').trim()||'功能',source:request.id,owner:topRouteKey??''}]);return;}const routeId=++discoverFunctionSequence.current;setDiscoverFunctions(old=>[...old,{routeId,id,title:String(payload.title??'').trim()||'功能',source:request.id}]);navigation.push('DiscoverFunction',{id:routeId});return;}
    if(type==='openComicList'){if(discoverListOpen.current)return;const tab=parseHomeTabs({data:{tabs:[{id:'discover-list',title:payload.title??object(payload.scene).title,scene:payload.scene}]}})[0];if(!tab){setError('图源列表配置无效');return;}discoverListOpen.current=true;setDiscoverListFilterReady(false);setDiscoverList({tab,source:request.id});navigation.push('DiscoverList');return;}
    if(type&&type!=='none')setError(`暂不支持图源功能：${type}`);
  };
  const startDiscoverPluginAction=(id:string,kind:PendingDiscoverAction['kind'],action?:Record<string,unknown>)=>{
    const installed=pluginRegistry.get(id);if(!installed){setError('图源未安装');return;}
    if(!installed.enabled){if(kind==='settings')navigation.push('StandalonePluginSettings',{id});else setError('请先启用该图源');return;}
    setError('');
    if(kind==='action'&&String(action?.type??'').trim()==='openWeb'){const page=parseDiscoverWeb(object(action?.payload));if(page)navigation.push('DiscoverWeb',page);else if(String(object(action?.payload).url??'').trim())setError('无效的网页链接');return;}
    if(kind==='action'&&!['openSearch','openComicInfo','openComicList','openPluginFunction'].includes(String(action?.type??'').trim())){const type=String(action?.type??'').trim();if(type&&type!=='none')setError(`暂不支持图源功能：${type}`);return;}
    if(discoverAction){setError('图源正在加载，请稍后重试');return;}
    const request:PendingDiscoverAction={id,kind,action};
    if(id===source){if(!runtime||runtimeSource!==id||!sourceGate.current.accepts(id)){setError('图源正在加载，请稍后重试');return;}executeDiscoverPluginAction(request,runtime);return;}
    pendingDiscoverAction.current=request;setDiscoverAction(request);if(!selectSource(id)){pendingDiscoverAction.current=null;setDiscoverAction(null);setError('图源正在切换，请稍后重试');}
  };
  useEffect(()=>{if(!discoverAction)return;if(screen!=='discover'){pendingDiscoverAction.current=null;setDiscoverAction(null);return;}if(source!==discoverAction.id||sourceLoading)return;if(sourceError){pendingDiscoverAction.current=null;setDiscoverAction(null);setError(sourceError);return;}if(!runtime||runtimeSource!==source||!sourceGate.current.accepts(source))return;pendingDiscoverAction.current=null;setDiscoverAction(null);executeDiscoverPluginAction(discoverAction,runtime);},[discoverAction,screen,source,sourceLoading,sourceError,runtime,runtimeSource]);
  // 搜索路由尚未入栈时，返回先撤销搜索，不能移除它的父路由。
  const cancelPendingSearchFlow=()=>{if(screen!=='search'||pendingSearchFlow.current===null||(searchOrigin!=='detail'&&searchOrigin!=='offlineDetail'&&searchOrigin!=='discover'&&searchOrigin!=='more'&&searchOrigin!=='home'&&searchOrigin!=='cloudFavorites'))return false;back();return true;};
  const searchBody= <View style={styles.flex}>
      {showSearchResult?<SearchResultBar dark={darkTheme} keyword={lastSearch.current} disabled={!runtime||runtimeSource!==source||busy} onBack={back} onEdit={editResultSearch} onFilter={openSearchFilter}/>:showHomeSearchInput?<SearchInputBar dark={darkTheme} keyword={keyword} autoFocus={homeSearchAutoFocus.current} disabled={loadingPolicy.sourceDisabled} onChange={setKeyword} onBack={back} onSubmit={()=>openAggregate(keyword)} onFilter={()=>{setAggregateDraft(Object.fromEntries(sourceOptions.map(item=>[item.id,aggregateSelection.current?.[item.id]??true])));setAggregateSelectorOpen(true);}}/>:showSingleSearchInput?<SearchInputBar dark={darkTheme} keyword={keyword} autoFocus={singleSearchAutoFocus.current} filterLabel="高级筛选" disabled={!runtime||runtimeSource!==source||busy} onChange={setKeyword} onBack={back} onSubmit={()=>startSingleInputSearch(keyword)} onFilter={openSearchFilter}/>:<>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.readerSettings} contentContainerStyle={styles.readerSettingsContent}><Button label={`图源：${currentSourceName} ▾`} disabled={loadingPolicy.sourceDisabled} onPress={()=>setSourceSelectorOpen(true)}/><Button label="图源管理" disabled={loadingPolicy.sourceDisabled} onPress={()=>openPluginManager()}/><Button label="图源设置" disabled={!runtime||runtimeSource!==source||busy} onPress={openPluginSettings}/><Button label="登录" disabled={!runtime || runtimeSource!==source || !sourceGate.current.accepts(runtimeSource) || busy} onPress={()=>openPluginLogin('other')} /><Button label="历史" disabled={loadingPolicy.localDisabled} onPress={()=>{setHistoryEntries(historyStore.list());setHistorySelection(null);setHistoryShelfQuery({...initialHistoryShelfQuery(shelfAvailable),sort:initialShelfSort(breezeStorage,'history') as 'dd'|'da'});navigateMainScreen('history');}} /><Button label="收藏" disabled={loadingPolicy.localDisabled} onPress={()=>{setFavoriteEntries(favoriteStore.list());setFavoritePath([]);setFavoriteShelfQuery(initialFavoriteShelfQuery(initialShelfSort(breezeStorage,'favorite')));navigateMainScreen('favorites');}} /><Button label="云端收藏" disabled={!runtime||runtimeSource!==source||busy} onPress={()=>{setCloudFavoriteOrigin('search');setCloudFavoriteVisited(true);navigateMainScreen('cloudFavorites');}} /><Button label="追更" disabled={loadingPolicy.localDisabled} onPress={openFollows} /><Button label="下载" disabled={loadingPolicy.localDisabled} onPress={()=>{setDownloads(offlineLibrary.list());setDownloadPath([]);setDownloadShelfQuery({...initialDownloadShelfQuery(downloadAvailable),sort:initialShelfSort(breezeStorage,'download')});navigateMainScreen('downloads');}} /><Button label="书架设置" onPress={()=>setShelfSettingsOpen(true)}/>{showSearchBookmark&&<Button label="搜索书签" disabled={loadingPolicy.localDisabled} onPress={()=>openSearchBookmarks(true)}/>}<Button label="屏蔽词" disabled={busy} onPress={()=>setMaskedDialog(true)}/><Button label={detailLayout?"详情布局：开":"详情布局：关"} onPress={()=>{const value=!detailLayout;breezeStorage.set('bookshelf:detailLayout',String(value));setDetailLayout(value);}}/></ScrollView>
      <View style={{flexDirection:"row",alignItems:"center",marginHorizontal:16,marginVertical:8,paddingHorizontal:12,borderRadius:24,backgroundColor:darkTheme?"#2b2930":"#f1eff5"}}><Text style={{fontSize:20,color:themeColors.accent,marginRight:8}}>⌕</Text><TextInput value={keyword} onChangeText={setKeyword} onSubmitEditing={()=>search()} placeholder="搜索漫画" placeholderTextColor={darkTheme?"#cac4d0":"#777"} returnKeyType="search" style={{flex:1,minHeight:46,color:darkTheme?"#e6e0e9":"#222",fontSize:16}}/><Pressable accessibilityRole="button" accessibilityLabel="搜索" disabled={!runtime||runtimeSource!==source||!sourceGate.current.accepts(runtimeSource)||busy} onPress={()=>search()}><Text style={{color:themeColors.accent,padding:8}}>搜索</Text></Pressable></View><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}} contentContainerStyle={{paddingHorizontal:12}}><Button label="图源首页" disabled={!runtime||runtimeSource!==source||busy} onPress={()=>{setHomeVisited(true);navigateMainScreen('home');}}/><Button label="筛选" disabled={!runtime||runtimeSource!==source||busy} onPress={openSearchFilter}/><Button label="聚合图源" disabled={loadingPolicy.sourceDisabled} onPress={()=>{setAggregateDraft(Object.fromEntries(sourceOptions.map(item=>[item.id,aggregateSelection.current?.[item.id]??true])));setAggregateSelectorOpen(true);}}/><Button label="聚合搜索" disabled={loadingPolicy.sourceDisabled} onPress={()=>openAggregate(keyword)}/></ScrollView></>}
      {bookmarkPicking&&<View style={styles.row}><Text style={styles.hint}>选择一部漫画作为书签锚点</Text><Button label="取消" onPress={()=>{setBookmarkPicking(false);setPickedBookmarkId(null);}}/><Button label="确认书签" onPress={savePickedBookmark}/></View>}
      <FlatList ref={searchListRef} onScrollToIndexFailed={bookmarkReveal.current.onFailure} keyboardShouldPersistTaps="always" onTouchStart={()=>{bookmarkReveal.current.cancel();if(showHomeSearchInput||showSingleSearchInput)Keyboard.dismiss();}} onScroll={event=>{if(results){const e=event.nativeEvent;setSearchActionsVisible(searchResultScroll.current.update(e.contentOffset.y));if(!bookmarkReveal.current.pending&&canLoadSearchPage({hasResults:true,hasReachedMax:results.paging.hasReachedMax,busy,failed:searchMoreFailed,bookmarkPicking})&&isSearchNearBottom({contentHeight:e.contentSize.height,viewportHeight:e.layoutMeasurement.height,offset:e.contentOffset.y}))search(results.paging.page+1);}}} scrollEventThrottle={16} scrollEnabled={!bookmarkPicking} key={`${detailLayout}-${comicColumns}`} numColumns={comicColumns} contentContainerStyle={{flexGrow:1,paddingHorizontal:showSearchResult?10:16,paddingTop:showSearchResult?10:12}} columnWrapperStyle={comicColumns>1?{gap:detailLayout?10:15}:undefined} data={visibleSearchItems} ListHeaderComponent={!results&&!showSearchResult?<SearchHistoryView keyword={keyword} dark={darkTheme} history={searchHistory} newestFirst={newestSearchFirst} onSort={()=>setNewestSearchFirst(!newestSearchFirst)} onClear={()=>setSearchHistory(searchHistoryStore.clear())} onOpen={showSingleSearchInput?startSingleInputSearch:openAggregate} onRemove={value=>setSearchHistory(searchHistoryStore.remove(value))}/>:undefined} keyExtractor={(item,index)=>`${item.id}-${index}`} renderItem={({item})=><View style={{marginBottom:detailLayout?8:15}}>{detailLayout?<ComicDetailRow dark={darkTheme} item={item} source={source} images={onlineImages} width={comicCardWidth} onPress={()=>{if(bookmarkPicking)setPickedBookmarkId(searchResultItemKey(item));else {setBookmarkHighlight(null);openDetail(item.id,item.title);}}}/>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={source} images={onlineImages} width={comicCardWidth} onPress={()=>{if(bookmarkPicking)setPickedBookmarkId(searchResultItemKey(item));else {setBookmarkHighlight(null);openDetail(item.id,item.title);}}}/>}{((bookmarkPicking&&pickedBookmarkId===searchResultItemKey(item))||bookmarkHighlight===searchResultItemKey(item))&&<View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderWidth:3,borderColor:'#6750a4',borderRadius:5}}/>}</View>} ListEmptyComponent={showSearchResult?<SearchResultEmpty dark={darkTheme} pending={!results&&searchPending} failed={!!failedSearch} error={error} hasReachedMax={!!results?.paging.hasReachedMax} onRetry={()=>{if(failedSearch)search(failedSearch.page,failedSearch.jump,failedSearch);}}/>:undefined} ListFooterComponent={results?<SearchResultFooter dark={darkTheme} hasItems={visibleSearchItems.length>0} hasReachedMax={results.paging.hasReachedMax} pending={searchPending} failed={searchMoreFailed} bookmarkPicking={bookmarkPicking} disabled={busy} onMore={()=>search(results.paging.page+1)}/>:undefined}/>
      {results&&!bookmarkPicking&&searchActionsVisible&&<SearchResultActions onSubscribe={showSubscriptions&&topRoute==='SearchFlow'?subscriptions.toggle:undefined} subscribed={subscriptions.subscribed} english={englishSubscriptions} dark={darkTheme} leftHand={leftHandMode} onBookmark={showSearchBookmark?()=>{setBookmarkPicking(true);setPickedBookmarkId(null);}:undefined} page={results.paging.page} disabled={busy} onTop={()=>searchListRef.current?.scrollToOffset({offset:0,animated:true})} onJump={page=>search(page,true)}/>}
    </View>;
  const aggregateContent=<SafeAreaView style={[styles.root,{backgroundColor:themeColors.bg}]} edges={['top','bottom']}><Header dark={darkTheme} title="聚合搜索" back={()=>navigation.goBack()}/>{aggregate&&<View style={{flex:1}}><AggregateSearchView dark={darkTheme} key={aggregate.id} sources={aggregate.sources} keyword={aggregate.keyword} extern={aggregate.extern} maskedKeywords={maskedKeywords} initialSelected={aggregateSelection.current} onSelection={value=>{aggregateSelection.current=value;}} onEditSearch={()=>navigation.goBack()} open={(item,signal)=>item.bundle?openHtyfComicPlugin(item.id,item.bundle,signal):openHtyfBuiltinPlugin(item.id,signal)} renderItems={(item,items)=><AggregateCards source={item} items={items} onOpen={(entry,id,title)=>openStored({source:entry.id,comicId:id,title},'aggregate')}/>} onSource={item=>{if(item.id===source&&!sourceLoading&&(!runtime||runtimeSource!==source)){setError('该图源当前不可用');return;}if(item.id!==source&&!selectSource(item.id)){setError('图源正在切换，请稍后重试');return;}const pending={source:item.id,keyword:aggregate.keyword,extern:{...aggregate.extern}};pendingAggregateRef.current.set(pending);setPendingAggregateSearch(pending);}}/></View>}
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{busy&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>;
  const aggregateResultContent=<SafeAreaView style={[styles.root,{backgroundColor:themeColors.bg}]} edges={['top','bottom']}>{screen==='search'&&<FocusedRouteContent>{searchBody}</FocusedRouteContent>}
    {!!(error&&!failedSearch&&!searchMoreFailed)&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{loadingPolicy.showLoading&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>;
  const searchFlowContent=<SafeAreaView style={[styles.root,{backgroundColor:themeColors.bg}]} edges={['top','bottom']}>{screen==='search'&&!showSearchResult&&!showHomeSearchInput&&!showSingleSearchInput&&<Header dark={darkTheme} title="搜索" back={back}/>}{screen==='search'&&searchBody}{subscriptions.reminder}
    {!!(error&&!failedSearch&&!searchMoreFailed)&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{loadingPolicy.showLoading&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>;
  const bookmarksContent=<SafeAreaView style={styles.root} edges={['top','bottom']}><Header title="搜索书签" back={()=>navigation.goBack()}/>
 <View style={styles.flex}><View style={styles.row}><Button label="筛选书签" onPress={()=>setBookmarkFilterOpen(true)}/></View><SearchBookmarkList items={visibleSearchBookmarks(bookmarks,bookmarkSources,bookmarkAscending)} filtered={bookmarks.length>0} sourceName={id=>sourceOptions.find(option=>option.id===id)?.name||id} cover={item=><ComicCover cover={item.anchorCover} comicId={item.anchorComicId} source={item.source} images={item.source===source?onlineImages:null} width={84} height={112}/>} onOpen={openBookmark} onRemove={item=>{searchBookmarkStore.remove(item.uniqueKey);setBookmarks(searchBookmarkStore.list());void jssdk.showToast({title:'书签已删除',type:'success'});}}/></View>
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{busy&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>;
  const followsContent=<SafeAreaView style={[styles.root,{backgroundColor:themeColors.bg}]} edges={['top','bottom']}><Header dark={darkTheme} title={englishSubscriptions?'Follow':'追更'} back={()=>navigation.goBack()}/>
  {showSubscriptions&&<View style={{flexDirection:'row',marginHorizontal:14,marginVertical:6,padding:4,borderRadius:16,backgroundColor:themeColors.bg}}>
    {[englishSubscriptions?'Comic updates':'漫画追更',englishSubscriptions?'Search subscriptions':'搜索订阅'].map((label,i)=>{
      const selected=subscriptionsTab===(i===1);
      return <Pressable key={label} accessibilityRole="tab" accessibilityState={{selected}} onPress={()=>{setSubscriptionsTab(i===1);setError('');}} style={{flex:1,borderRadius:13,minHeight:42,alignItems:'center',justifyContent:'center',backgroundColor:selected?themeColors.surface:'transparent'}}>
        <Text style={{fontWeight:'600',color:selected?themeColors.accent:themeColors.secondary}}>{label}{i===1&&subscriptionUnread?' · '+subscriptionUnread:''}</Text>
      </Pressable>;
    })}
  </View>}
  {showSubscriptions&&subscriptionsTab?<><SearchSubscriptionList items={subscriptions.items} dark={darkTheme} english={englishSubscriptions} busy={busy}
    sourceName={id=>pluginRegistry.get(id)?.name||id}
    cover={item=><ComicCover width={84} height={112} cover={item.cover} comicId={item.detectedFirstComicId||item.lastFirstComicId} source={item.source} images={item.source===source?onlineImages:null}/>}
    onCheck={checkSubscriptions} onOpen={openSubscription} onDelete={removeSubscription}
    onRead={()=>{try{subscriptions.store?.markAllRead();subscriptions.refresh();void jssdk.showToast({title:englishSubscriptions?'Marked all as read':'已全部标为已读',type:'success'});}catch(e){setError(message(e));}}}/>
    {!!subscriptions.error&&<Text accessibilityRole="alert" style={styles.error}>{subscriptions.error}</Text>}</>:<View style={styles.flex}><View style={styles.row}><Button label={followFilter==='all'?'全部':'未读'} disabled={busy} onPress={()=>setFollowFilter(followFilter==='all'?'unread':'all')}/><Button label={followSort==='lastRead'?'按阅读时间':'按更新时间'} disabled={busy} onPress={()=>setFollowSort(followSort==='lastRead'?'update':'lastRead')}/><Button label="全部已读" disabled={busy} onPress={()=>{try{followStore.markAllRead((source,id)=>historyStore.get(source,id));setFollowEntries(followStore.list());}catch(e){setError(message(e));}}}/><Button label="检查更新" disabled={busy||!followEntries.length} onPress={()=>checkFollows(followEntries)}/></View><FlatList data={visibleFollows(followEntries,(source,id)=>historyStore.get(source,id),followFilter,followSort)} keyExtractor={item=>item.uniqueKey} ListEmptyComponent={<Text style={styles.hint}>{followFilter==='unread'?'暂无未读更新':'暂无追更'}</Text>} renderItem={({item})=>{const unread=unreadFollowCount(item,historyStore.get(item.source,item.comicId));let cover:Record<string,unknown>={};try{cover=object(JSON.parse(item.cover));}catch{/* 损坏封面按无封面展示 */}return <View style={styles.comicItem}><Pressable style={{flex:1,flexDirection:'row'}} onPress={()=>openStored(item,'follows')}><ComicCover cover={cover} comicId={item.comicId} source={item.source} images={item.source===source?onlineImages:null}/><View style={styles.comicText}><Text style={styles.itemTitle}>{item.title || item.comicId}</Text><Text style={styles.hint}>{item.detectedChapterTitle}{unread?` · ${unread} 话未读`:''}{followStore.lastCheckFailed(item.source,item.comicId)?' · 检查失败':''}</Text></View></Pressable><Button label="检查" disabled={busy} onPress={()=>checkFollows([item])}/></View>;}}/></View>}
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{busy&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>;
  const pluginManagerContent=<SafeAreaView style={styles.root} edges={['top','bottom']}><Header title="图源管理" back={()=>navigation.goBack()}/>
 <View style={styles.flex}><View style={styles.row}><TextInput value={pluginUrl} onChangeText={setPluginUrl} placeholder="图源脚本 URL（.js / .cjs / .br）" autoCapitalize="none" keyboardType="url" style={[styles.input,{flex:1,minWidth:0}]}/><Button label="安装" disabled={busy||!pluginUrl.trim()} onPress={()=>void run(async current=>{await installPluginFromUrl({url:pluginUrl,registry:pluginRegistry,inspect:inspectHtyfPlugin,builtinIds:[]});if(current()){setInstalledPlugins(pluginRegistry.list());setPluginUrl('');}})}/></View><View style={styles.row}><Button label="云端图源" disabled={busy} onPress={openPluginCloud}/><Button label="从本地文件安装" disabled={busy} onPress={()=>void run(async current=>{await importLocalPlugin({registry:pluginRegistry,inspect:inspectHtyfPlugin,builtinIds:[]});if(current())setInstalledPlugins(pluginRegistry.list());})}/></View><Text style={styles.hint}>仅安装你信任的图源。长按图源可删除。</Text><FlatList data={installedPlugins} keyExtractor={item=>item.id} ListEmptyComponent={<Text style={styles.hint}>暂无自定义图源</Text>} renderItem={({item})=><Pressable style={styles.listItem} onLongPress={()=>void confirmDialog({title:locale==='en_US'?'Delete plugin':'删除插件',description:item.name+' · '+(locale==='en_US'?'Delete this plugin and its settings, downloads, favorites and history?':'确认删除该插件？将删除此插件的配置、下载、收藏和历史记录。'),confirmText:locale==='en_US'?'Delete':'删除',cancelText:locale==='en_US'?'Cancel':'取消',onConfirm:()=>void run(async()=>{await deleteManagedPlugin(item);if(source===item.id)closePluginRoutes();})})} onPress={()=>{pluginRegistry.setEnabled(item.id,!item.enabled);setInstalledPlugins(pluginRegistry.list());if(item.enabled&&source===item.id&&selectSource(initialHomeSource(breezeStorage,pluginRegistry.list(),[],'',DEFAULT_SOURCE_ID)))closePluginRoutes();}}><Text style={styles.itemTitle}>{item.name} · {item.enabled?'已启用':'已停用'}</Text><Text style={styles.description}>{item.id} · {item.version}</Text></Pressable>}/></View>
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{busy&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>;
  const pluginCloudContent=<SafeAreaView style={[styles.root,{backgroundColor:themeColors.bg}]} edges={['top','bottom']}>
    <PluginStore dark={darkTheme} english={locale==='en_US'} installed={installedPlugins}
      header={(title,action)=><Header dark={darkTheme} title={title} action={action} back={()=>navigation.goBack()}/>}
      load={fetchCloudCatalog} busy={busy} message={cloudMessage} error={error}
      install={request=>{setCloudMessage('');void run(async current=>{
        const options={registry:pluginRegistry,inspect:inspectHtyfPlugin,builtinIds:[]};
        const installed=request.kind==='local'?await importLocalPlugin(options):
          request.kind==='network'?await installPluginFromUrl({...options,url:request.url}):
          await installCloudPlugin({...options,item:request.item});
        if(!current()||!installed)return;
        setInstalledPlugins(pluginRegistry.list());
        setCloudMessage(installed.name+(locale==='en_US'?' installed':' 安装成功'));
        if(source===installed.id){setRuntime(null);setRuntimeSource('');setSourceRevision(v=>v+1);closePluginRoutes();}
      });}}/>
  </SafeAreaView>;
  const reloadSettings=useRef<string|null>(null);
  useEffect(()=>{
    const refresh=(id:string,removed?:boolean)=>{
      warmup.invalidate(id);
      const next=pluginRegistry.list();setInstalledPlugins(next);
      if(!removed)return;
      setFavoriteEntries(favoriteStore.list());setHistoryEntries(historyStore.list());
      setDownloads(offlineLibrary.list());setDownloadVersion(n=>n+1);
      const fallback=initialHomeSource(breezeStorage,next,[],'',DEFAULT_SOURCE_ID);
      setHomeSourceId(previous=>previous===id?fallback:previous);
      if(source===id){reloadSettings.current=null;selectSource(fallback,true);}
    };
    pluginRuntimeListeners.add(refresh);
    return ()=>{pluginRuntimeListeners.delete(refresh);};
  },[warmup,source]);
  useEffect(()=>{
    if(!runtime||runtimeSource!==source||reloadSettings.current!==source||!pluginSettingsOpen.current)return;
    reloadSettings.current=null;
    void run(async current=>{
      const next=await loadPluginSettings(runtime.plugin);
      if(current())setPluginSettings(next);
    });
  },[runtime,runtimeSource,source,run]);
  const discoverPlugins=useMemo(()=>installedPlugins.map(item=>{
    const debug=readPluginDebug(breezeStorage,item.id);
    return {...item,inspectionKey:debug.enabled?debug.url:''};
  }),[installedPlugins]);
  const managedPlugin=installedPlugins.find(entry=>entry.id===source);
  const management=managedPlugin?<InstalledManagement onRemoved={()=>{const s=navigation.getState();if(s.routes[s.index]?.name==='PluginSettings')navigation.goBack();}} key={source} item={managedPlugin} dark={darkTheme} english={locale==='en_US'} busy={busy||sourceLoading}
    onChanged={(notice,reload)=>{
      setPluginSettingMessage(notice);
      if(!reload)return;
      reloadSettings.current=source;
      setPluginSettings(null);setRuntime(null);setRuntimeSource('');setSourceRevision(v=>v+1);
    }}/>:null;
  const pluginSettingsContent=<SafeAreaView style={[styles.root,{backgroundColor:themeColors.bg}]} edges={['top','bottom']}><Header dark={darkTheme} title={currentSourceName+(locale==='en_US'?' settings':' 设置')} back={()=>navigation.goBack()}/>
 <View style={styles.flex}>{!!pluginSettingMessage&&<Text style={styles.hint}>{pluginSettingMessage}</Text>}{!busy&&!sourceLoading&&(!pluginSettings||!runtime)&&management&&<ScrollView contentContainerStyle={{paddingHorizontal:16,paddingBottom:24}}>{!!sourceError&&<Text accessibilityRole="alert" style={styles.error}>{sourceError}</Text>}{management}</ScrollView>}{pluginSettings&&runtime&&<PluginSettingsView management={management} onDetail={owner=>navigation.push('PluginDetail',{id:source,owner})} plugin={runtime.plugin} onLogin={()=>openPluginLogin('pluginSettings')} dark={darkTheme} locale={locale} settings={pluginSettings} busy={busy} onCommit={(field,value)=>void run(async current=>{const result=await commitPluginSetting(runtime.plugin,breezeStorage,source,field,value,config=>{if(current())openWebLogin(config,runtime.plugin);});if(current()){setPluginSettings(old=>old?{...old,values:{...old.values,[field.key]:value}}:old);setPluginSettingMessage(locale==='en_US'?'Saved':'已保存');}})} onAction={path=>void run(async current=>{const result=object(await runtime.plugin.call(path,[{extern:{}}]));const data=object(result.data);if(requiresPluginWebLogin(result)){const config=parseWebLogin(result);if(!config)throw new Error('网页登录配置无效');if(current())openWebLogin(config,runtime.plugin);return;}if(current())setPluginSettingMessage(String(result.message??data.message??'操作成功'));})}/>}</View>
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{busy&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>;
  const pluginLoginContent=<SafeAreaView style={[styles.root,{backgroundColor:themeColors.bg}]} edges={['top','bottom']}><Header dark={darkTheme} title={login?.title||(locale==='en_US'?'Login':'登录')} back={()=>navigation.goBack()}/>
 {login&& <ScrollView contentContainerStyle={styles.content}>{login.fields.map(field=>field.kind==='slider-captcha'&&field.sliderCreateFnPath&&field.sliderVerifyFnPath?null:<View key={field.key}><Text style={[styles.label,{color:themeColors.text}]}>{field.label}{field.required?' *':''}</Text>{field.kind==='captcha-image'&&captchas[field.key]&&<Pressable onPress={()=>void run(current=>refreshCaptcha(login,field.key,current))}><Image source={{uri:`data:image/png;base64,${captchas[field.key]}`}} style={styles.captcha} resizeMode="contain" /></Pressable>}<TextInput value={loginValues[field.key] ?? ''} onChangeText={value=>setLoginValues(old=>({...old,[field.key]:value}))} placeholder={field.placeholder} secureTextEntry={field.kind==='password'} multiline={field.kind==='multiline'} style={[styles.input,{backgroundColor:themeColors.surface,color:themeColors.text,borderColor:themeColors.border}]} placeholderTextColor={themeColors.hint}/>{!!field.help&&<Text style={[styles.hint,{color:themeColors.secondary}]}>{field.help}</Text>}</View>)}<Button dark={darkTheme} label={login.submitLabel || (locale==='en_US'?'Login':'登录')} disabled={busy} onPress={performLogin}/></ScrollView>}
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{busy&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}
    {slider&&loginPlugin&&<SliderCaptchaView plugin={loginPlugin} field={slider.field} values={slider.values} onComplete={pass=>{if(resolveLoginSlider(sliderRef,slider,pass))setSlider(null);}}/>}</SafeAreaView>;
  useEffect(()=>{setDiscoverDialogs(old=>old.filter(dialog=>dialog.source===source));},[source]);
  const discoverDialogContent=discoverDialogs.map((dialog,index)=>runtime&&runtimeSource===dialog.source?<PluginFunctionDialog key={dialog.key} plugin={runtime.plugin} id={dialog.id} title={dialog.title} visible={isDiscoverDialogVisible(screen,topRouteKey,dialog.owner,index,discoverDialogs.length)} onClose={()=>setDiscoverDialogs(old=>old.filter(item=>item.key!==dialog.key))} onAction={action=>startDiscoverPluginAction(dialog.source,'action',action)} renderCard={(item,onPress,width,square)=>square?<Pressable accessibilityRole="button" accessibilityLabel={item.title||item.id} style={{width}} onPress={onPress}><View style={{borderRadius:10,overflow:'hidden'}}><ComicCover cover={object(item.data.cover)} comicId={item.id||item.title} source={dialog.source} images={onlineImages} width={width} height={width} borderRadius={10}/></View><Text numberOfLines={2} style={{fontSize:14,color:'#222',marginTop:5,textAlign:'center'}}>{item.title||item.id}</Text></Pressable>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={dialog.source} images={onlineImages} width={width} onPress={onPress}/>} />:null);
  const discoverFunctionContents=new Map<number,React.ReactNode>(discoverFunctions.map(entry=>[entry.routeId,<SafeAreaView style={styles.root} edges={['top','bottom']}><Header title={entry.title||'功能'} back={()=>navigation.goBack()}/>{runtime&&runtimeSource===entry.source&&<PluginFunctionPage plugin={runtime.plugin} id={entry.id} onAction={action=>startDiscoverPluginAction(entry.source,'action',action)} renderCard={(item,onPress,width,square)=>square?<Pressable accessibilityRole="button" accessibilityLabel={item.title||item.id} style={{width}} onPress={onPress}><View style={{borderRadius:10,overflow:'hidden'}}><ComicCover cover={object(item.data.cover)} comicId={item.id||item.title} source={entry.source} images={onlineImages} width={width} height={width} borderRadius={10}/></View><Text numberOfLines={2} style={{fontSize:14,color:'#222',marginTop:5,textAlign:'center'}}>{item.title||item.id}</Text></Pressable>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={entry.source} images={onlineImages} width={width} onPress={onPress}/>} />}{!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{busy&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>]));
  const discoverListContent=<SafeAreaView style={styles.root} edges={['top','bottom']}><Header title={discoverList?.tab.title||'漫画列表'} back={()=>navigation.goBack()} action={discoverList?.tab.filter?{label:'筛选',disabled:!discoverListFilterReady,onPress:()=>discoverListRef.current?.openFilter()}:undefined}/>{discoverList&&runtime&&runtimeSource===discoverList.source&&<PluginScene ref={discoverListRef} plugin={runtime.plugin} tab={discoverList.tab} detailLayout={detailLayout} filterInHeader onFilterReady={setDiscoverListFilterReady} onLogin={error=>{if(error instanceof PluginUnauthorizedError)openPluginLogin('discoverList');}} renderItem={(item,targetId,width=128)=><View style={{marginBottom:detailLayout?8:15}}>{detailLayout?<ComicDetailRow item={item} source={discoverList.source} images={onlineImages} width={width} onPress={()=>openDetail(item.id,item.title,'discover',{},targetId)}/>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={discoverList.source} images={onlineImages} width={width} onPress={()=>openDetail(item.id,item.title,'discover',{},targetId)}/>}</View>}/>}{!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{busy&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>;
  useLayoutEffect(()=>{
    discoverFunctionBridge.publish({contents:discoverFunctionContents,onRemove:id=>{const owner=navigation.getState().routes.find(route=>route.name==='DiscoverFunction'&&(route.params as {id?:number}|undefined)?.id===id)?.key;setDiscoverFunctions(old=>old.filter(entry=>entry.routeId!==id));if(owner)setDiscoverDialogs(old=>old.filter(dialog=>dialog.owner!==owner));cancelManagedOperation();}});
    discoverListBridge.publish({content:discoverListContent,active:!!discoverList,onBack:()=>{discoverListOpen.current=false;setDiscoverList(null);setDiscoverListFilterReady(false);cancelManagedOperation();}});
    searchFlowBridge.publish({content:searchFlowContent,active:screen==='search',beforeRemove:()=>{if(screen!=='search')return false;if(!searchOrigin&&!searchResultFromInput&&!bookmarkPicking&&!pendingOfflineAction&&!waitingOpen)return false;back();return true;},onBack:()=>{restoringSearchParent.current=false;cancelManagedOperation();searchRequest.current=null;setSearchPending(false);if(screen==='search'&&!searchOrigin&&!searchFlowNavigation.isLeaving())setScreen(lastMainScreen.current);}});
    aggregateBridge.publish({content:aggregateContent,active:true,beforeRemove:()=>{
      if(cancelPendingSearchFlow())return true;
      const parent=aggregateHomeParent.current,action=aggregateBackAction({pendingDetailOrigin:pendingOpen.current.peek()?.origin,pendingSourceSearch:!!pendingAggregateRef.current.peek(),parentSource:parent?.source,currentSource:source});
      if(action==='cancelDetail'){pendingOpen.current.cancel();setWaitingOpen(false);setError('');return true;}
      if(action==='cancelSourceSearch'){pendingAggregateRef.current.cancel();setPendingAggregateSearch(null);setError('');return true;}
      if(action==='restoreHome'&&parent){const target={source:parent.source,keyword:aggregate?.keyword??keyword};if(!selectSource(parent.source)){setError('图源正在切换，请稍后重试');return true;}pendingAggregateReturn.current=target;}
      return false;
    },onBack:()=>{aggregateOpen.current=false;cancelManagedOperation();setAggregate(null);setResults(null);setFailedSearch(null);setSearchResultFromInput(false);if(homeSearchInput||aggregateHomeParent.current){setHomeSearchInput(true);setSearchOrigin('home');}else setSearchOrigin(aggregateSearchParent.current);aggregateSearchParent.current=null;setScreen('search');}});
    aggregateResultBridge.publish({content:aggregateResultContent,active:true,beforeRemove:()=>{
      if(cancelPendingSearchFlow())return true;
      const action=aggregateResultBackAction({bookmarkPicking,searchResultFromInput,pendingDetailOrigin:pendingOpen.current.peek()?.origin});
      if(action==='cancelBookmark'){setBookmarkPicking(false);setPickedBookmarkId(null);return true;}
      if(action==='editSearch'){operation.current++;searchRequest.current=null;setSearchPending(false);setBusy(false);setError('');setResults(null);setFailedSearch(null);setSearchMoreFailed(false);setSearchResultFromInput(false);return true;}
      if(action==='cancelDetail'){pendingOpen.current.cancel();setWaitingOpen(false);setError('');return true;}
      return false;
    },onBack:()=>{aggregateResultOpen.current=false;cancelManagedOperation();searchRequest.current=null;setSearchPending(false);setSearchOrigin(null);setSingleSearchInput(false);}});
    bookmarksBridge.publish({content:bookmarksContent,active:true,beforeRemove:()=>{if(!pendingBookmarkRef.current)return false;pendingBookmarkRef.current=null;setPendingBookmark(null);setError('');return true;},onBack:()=>{if(bookmarkRoute.didRemove()==='replay')return;cancelManagedOperation();setBookmarkFilterOpen(false);setResults(null);setFailedSearch(null);const parent=bookmarkRoute.takeParentScreen()??'search';setSearchOrigin(bookmarkRoute.takeParentOrigin()??null);setSearchResultFromInput(false);setScreen(parent as Screen);if(parent!=='search')setTimeout(()=>{const state=navigation.getState();if(state.routes[state.index]?.name==='SearchFlow')searchFlowNavigation.leave(navigation,()=>{});},0);}});
    followsBridge.publish({content:followsContent,active:true,beforeRemove:()=>{if(cancelPendingSearchFlow())return true;if(pendingOpen.current.peek()?.origin!=='follows')return false;pendingOpen.current.cancel();setWaitingOpen(false);setError('');return true;},onBack:()=>{followsOpen.current=false;followCheckController.current?.abort();followCheckController.current=null;cancelManagedOperation();setScreen(followsUnderlyingScreen.current);}});
    pluginManagerBridge.publish({content:pluginManagerContent,active:true,onBack:()=>{pluginManagerOpen.current=false;cancelManagedOperation();}});
    pluginCloudBridge.publish({content:pluginCloudContent,active:true,onBack:()=>{pluginCloudOpen.current=false;cancelManagedOperation();}});
    pluginSettingsBridge.publish({content:pluginSettingsContent,active:true,onBack:()=>{pluginSettingsOpen.current=false;reloadSettings.current=null;cancelManagedOperation();}});
    pluginLoginBridge.publish({content:pluginLoginContent,active:true,beforeRemove:()=>{if(!cancelLoginSlider(sliderRef))return false;setSlider(null);return true;},onBack:()=>{pluginLoginOpen.current=false;if(loginSessionId!==undefined)settingsLogins.close(loginSessionId);setLogin(null);setLoginValues({});setCaptchas({});cancelManagedOperation();}});
  });
  useEffect(()=>()=>{discoverFunctionBridge.clear();discoverListBridge.clear();pluginManagerBridge.clear();pluginCloudBridge.clear();pluginSettingsBridge.clear();pluginLoginBridge.clear();followsBridge.clear();bookmarksBridge.clear();aggregateBridge.clear();aggregateResultBridge.clear();searchFlowBridge.clear();},[]);
  const rootTab:MainTab|null=screen==='home'?'home':screen==='cloudFavorites'?'cloud':screen==='favorites'||screen==='history'||screen==='downloads'?'shelf':screen==='discover'?'discover':screen==='more'?'more':null;
  const showMainScreen=(target:MainScreen):boolean=>{if(screenRef.current==='reader')return leaveReader(target);setScreen(target);return true;};
  const navigateMainScreen=(target:MainScreen):boolean=>{const prepare=()=>setScreenWithNavigation(target);if(screenRef.current==='search'&&pendingSearchFlow.current===null){const result=searchFlowNavigation.leave(navigation,prepare);if(result!=='unavailable')return result==='left';}prepare();return true;};
  const selectMainTab=(requested:MainTab):boolean=>{const tab=normalizeTab(requested,shownTabs);setError('');if(tab==='home'){const wanted=initialHomeSource(breezeStorage,pluginRegistry.list(),[],'',DEFAULT_SOURCE_ID);if(wanted!==homeSourceId)setHomeSourceId(wanted);if(wanted!==source){pendingHomeSource.current=wanted;if(!selectSource(wanted)){pendingHomeSource.current=null;setError('图源正在切换，请稍后重试');return false;}}setHomeVisited(true);return showMainScreen('home');}if(tab==='cloud'){setCloudFavoriteOrigin('home');setCloudFavoriteVisited(true);return showMainScreen('cloudFavorites');}if(tab==='shelf'){const firstVisit=lastShelfTab.current===null,target=lastShelfTab.current??readShelfHome(breezeStorage);if(firstVisit){setFavoriteShelfQuery(old=>({...old,sort:initialShelfSort(breezeStorage,'favorite')}));setHistoryShelfQuery(old=>({...old,sort:initialShelfSort(breezeStorage,'history') as 'dd'|'da'}));setDownloadShelfQuery(old=>({...old,sort:initialShelfSort(breezeStorage,'download')}));}lastShelfTab.current=target;if(target==='favorites')setFavoriteEntries(favoriteStore.list());else if(target==='history')setHistoryEntries(historyStore.list());else setDownloads(offlineLibrary.list());return showMainScreen(target);}return showMainScreen(tab);};
  // 从设置或跨页面返回时，纠正被隐藏的标签，同时保留书架的上次位置。
  useLayoutEffect(()=>{if(mainFocused&&rootTab&&!shownTabs.includes(rootTab))selectMainTab(rootTab);},[mainFocused,rootTab,shownTabs]);
  const selectShelfTab=(tab:ShelfTab)=>{lastShelfTab.current=tab;if(tab==='favorites')setFavoriteEntries(favoriteStore.list());else if(tab==='history')setHistoryEntries(historyStore.list());else setDownloads(offlineLibrary.list());setScreen(tab);};
  const canReadOffline=screen==='offlineDetail'&&!!offlineComic?.chapters.some(item=>item.snapshot.docs.length&&!needsImageRefresh(offlineComic.source,item.imageRevision,knownJmSource(breezeStorage,offlineComic.source),item.jmDecoded,item.imageKind));
  const detailColors=detailTheme(darkTheme),selectedDetailChapters=selectedDownloadChapters(detail?.chapters??[],selectedDownloadIds);
  const cancelTargets=screen==='detail'&&selectingDownloads?cancellableChapters(downloadTasks,source,comic.id,selectedDetailChapters):[];
  const taskLabels=infoMessages[locale];
  const cancelSelectedDownloads=()=>{
    if(!cancelTargets.length)return;
    const d=taskLabels.download,first=cancelTargets[0];
    confirmDialog({title:d.cancelDownload,description:cancelTargets.length===1
      ?d.cancelTaskConfirm.replace('$comicName',()=>[first.title,first.chapter.name].filter(Boolean).join(' '))
      :d.cancelSelectedConfirm.replace('$count',String(cancelTargets.length)),
      confirmText:taskLabels.ok,cancelText:taskLabels.cancel,onConfirm:()=>{
        if(htyfDownloadQueue.cancelBatch(cancelTargets)>0)void jssdk.showToast({title:d.tasksCancelled,type:'success'});
      }});
  };
  const downloadableSelected=selectedDetailChapters.filter(chapter=>!isChapterDownloadedInIds(detailDownloadedIds,chapter)&&(!taskFor(chapter)||taskFor(chapter)?.state==='failed'));
  const deletableSelected=screen==='detail'&&detail&&selectingDownloads?selectedDownloadedIds(offlineLibrary.get(source,comic.id),selectedDetailChapters,knownJmSource(breezeStorage,source)):[];
  const detailHomePending=useRef(false);
  function detailHome(){
    if(!selectMainTab('home'))return;
    operation.current++;setBusy(false);detailHomePending.current=true;
    pendingSearchFlow.current=null;searchFlowNavigation.cancel();detailListNavigation.cancelWaiting();
    detailSearchBack.current=[];recommendationBack.current=[];detailOffsets.current.clear();setDetailLists([]);
    setSearchOrigin(null);setSelectingDownloads(false);
    mainTabBridge.jump(normalizeTab('home',shownTabs));
  }
  const detailContent=<ReaderFontContext.Provider value={readerFontLoaded}><SafeAreaView style={[styles.root,darkTheme&&{backgroundColor:detailColors.background}]} edges={['top','bottom']}><Header title={screen==='offlineDetail'?offlineComic?.title??'下载章节':comic.title||String(info.title??'漫画')} back={back} dark={darkTheme} settingsLocale={detailEn?'en_US':'zh_CN'} tools={<DetailTools key={JSON.stringify([screen,localDetail?.source??source,comic.id])} dark={darkTheme} english={detailEn} following={following} disabled={busy||exportingDetail||(!localDetail&&!detail)} onHome={detailHome} onFollow={toggleFollow} onExport={localDetail?exportDetail:undefined} onEdit={localDetail?()=>navigation.push('ComicEdit',{source:localDetail.source,comicId:localDetail.comicId}):undefined}/>}/>
    {screen==='offlineDetail' && offlineComic && <OfflineChapterList header={<><View style={styles.detailCover}><ComicCover cover={object(offlineComic.comicMetadata?.cover)} comicId={offlineComic.comicId} source={offlineComic.source} images={null} width={150} height={220} borderRadius={14} previewLabel={clickCoverToRead?"点击封面开始阅读":undefined} onPreview={clickCoverToRead?()=>startOfflineRead():openImagePreview}/></View><View style={{alignSelf:'flex-start',borderRadius:99,paddingHorizontal:10,paddingVertical:5,backgroundColor:darkTheme?detailColors.chip:'#f2f0f5'}}><Text style={{fontSize:12,fontWeight:'700',color:darkTheme?detailColors.secondary:'#49454f'}}>{pluginRegistry.get(offlineComic.source)?.name||offlineComic.source}</Text></View><Text selectable style={[styles.title,{fontWeight:'800'},darkTheme&&{color:detailColors.text}]}>{offlineComic.title}</Text><OfflineComicMetadataView dark={darkTheme} key={JSON.stringify([offlineComic.source,offlineComic.comicId])} metadata={offlineComic.comicMetadata} comicId={offlineComic.comicId} source={offlineComic.source} onCopy={copyDetailLabel} onAction={action=>runOfflineDetailAction(offlineComic,action)}/><View style={{height:1,backgroundColor:darkTheme?detailColors.border:'#ebe7ef',marginVertical:4}}/>{history&&<DetailReadCard dark={darkTheme} chapters={offlineComic.chapters.map(item=>item.chapter)} history={history} disabled={busy||!canReadOffline} onPress={startOfflineRead}/>}</>} bottomInset={readerSafeInsets.bottom} key={`${offlineComic.source}:${offlineComic.comicId}`} ref={offlineChapterList} chapters={offlineComic.chapters} dark={darkTheme} busy={busy} needsRefresh={item=>needsImageRefresh(offlineComic.source,item.imageRevision,knownJmSource(breezeStorage,offlineComic.source),item.jmDecoded,item.imageKind)} onOpen={index=>openOfflineChapter(index)} onDelete={item=>deleteOfflineChapters([item.chapter],true)} onDeleteSelected={items=>deleteOfflineChapters(items.map(item=>item.chapter),false)} onDownloadGroup={()=>{void jssdk.showToast({title:'请选择要下载的章节',type:'info'});}} onSelectionChange={setOfflineSelection}/>}
    {screen==='detail' && detail && <SectionList ref={detailListRef} key={`${source}:${comic.id}`} style={styles.flex} contentOffset={{x:0,y:detailOffsets.current.get(JSON.stringify([source,comic.id]))??0}} onLayout={event=>{detailDimensions.current.viewport=event.nativeEvent.layout.height;tryRestoreDetailScroll(JSON.stringify([source,comic.id]));}} onContentSizeChange={(_,height)=>{detailDimensions.current.content=height;tryRestoreDetailScroll(JSON.stringify([source,comic.id]));}} onScrollBeginDrag={event=>{detailRestore.cancel();if(detailRestoreTimer.current)clearTimeout(detailRestoreTimer.current);detailOffsets.current.set(JSON.stringify([source,comic.id]),event.nativeEvent.contentOffset.y);}} onScroll={event=>{const key=JSON.stringify([source,comic.id]),offset=event.nativeEvent.contentOffset.y;if(detailRestore.observe(key,offset))detailOffsets.current.set(key,offset);}} scrollEventThrottle={16} contentContainerStyle={{padding:16,paddingBottom:100+readerSafeInsets.bottom}} sections={detailSections} onEndReached={()=>detailPreviewRef.current?.loadMore()} onEndReachedThreshold={0.1} stickySectionHeadersEnabled={detailGroups.length>1} keyExtractor={item=>`chapter-${item.index}`} extraData={{busy,downloadTasks,selectedDownloadIds,selectingDownloads,source,comic,detail,syncRevision,history}} ListHeaderComponent={<View style={{gap:12}}><View style={styles.detailCover}><ComicCover cover={object(info.cover)} comicId={comic.id} source={source} images={onlineImages} width={150} height={220} borderRadius={14} previewLabel={clickCoverToRead?"点击封面开始阅读":undefined} onPreview={clickCoverToRead?()=>startOnlineRead():openImagePreview}/></View><View style={{alignSelf:'flex-start',borderRadius:99,paddingHorizontal:10,paddingVertical:5,backgroundColor:darkTheme?detailColors.chip:'#f2f0f5',borderWidth:1,borderColor:darkTheme?detailColors.border:'#e5e0ea'}}><Text style={{fontSize:12,fontWeight:'700',color:darkTheme?detailColors.secondary:'#49454f'}}>{currentSourceName||source}</Text></View><Text selectable style={[styles.title,{fontWeight:'800'},darkTheme&&{color:detailColors.text}]}>{String(info.title ?? comic.title)}</Text>{detailInfo.titleMeta.length>0&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{detailInfo.titleMeta.map((label,index)=><Pressable key={`${label.name}-${index}`} style={[styles.detailChip,darkTheme&&{backgroundColor:detailColors.chip}]} onLongPress={()=>copyDetailLabel(label.copyText)}><Text style={[styles.itemTitle,darkTheme&&{color:detailColors.text}]}>{label.name}</Text></Pressable>)}</View>}{history&&<DetailReadCard dark={darkTheme} chapters={detail.chapters} history={history} disabled={busy||!detail.chapters.length} onPress={startOnlineRead}/>}<View style={{height:1,backgroundColor:darkTheme?detailColors.border:'#ebe7ef',marginVertical:4}}/>{visibleDetailActions.length>0&&<><DetailOperationCards actions={visibleDetailActions} locale={locale} allowComments={detail.normal.allowComments===true} allowLike={detail.normal.allowLike===true} dark={darkTheme} favorite={favorite} cloudFavorite={cloudFavorite} liked={liked} likeCount={typeof detail.normal.totalLikes==='number'?detail.normal.totalLikes:0} commentsCount={typeof detail.normal.totalComments==='number'?detail.normal.totalComments:0} onComments={()=>{if(detail.normal.allowComments!==true){setError(String(detail.normal.allowCommentsReason||'该图源不支持评论'));return;}navigation.push('Comments',{source,comicId:comic.id,title:String(info.title??comic.title)});}} busy={busy} onLike={toggleLike} onFavorite={toggleFavorite} onFavoriteFolders={chooseFavoriteFolders} onCloudFavorite={toggleCloudFavorite}/><View style={{height:1,backgroundColor:darkTheme?detailColors.border:'#ebe7ef',marginVertical:4}}/></>}{detailInfo.metadata.map((group,index)=><View key={`${group.name}-${index}`} style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8}}><Text style={[styles.itemTitle,darkTheme&&{color:detailColors.text}]}>{group.name}</Text>{group.values.map((label,i)=><Pressable key={`${label.name}-${i}`} style={[styles.detailChip,darkTheme&&{backgroundColor:detailColors.chip}]} onPress={()=>runDetailAction(label.action)} onLongPress={()=>copyDetailLabel(label.copyText)}><Text style={[styles.itemTitle,darkTheme&&{color:detailColors.text}]}>{label.name}</Text></Pressable>)}</View>)}{!!String(info.description??'').trim()&&<View><Text style={[styles.section,darkTheme&&{color:detailColors.text}]}>简介</Text><Text style={[styles.description,darkTheme&&{color:detailColors.secondary}]} numberOfLines={descriptionExpanded?undefined:5}>{String(info.description??'')}</Text>{String(info.description??'').length>90&&<Button dark={darkTheme} label={descriptionExpanded?'收起':'展开全文'} onPress={()=>setDescriptionExpanded(value=>!value)}/>}</View>}{(!!detailInfo.creator.name.trim()||!!String(detailInfo.creator.avatar.url??'').trim())&&<Pressable style={styles.row} onPress={()=>{if(detailInfo.creator.action.type!=='openWeb')runDetailAction(detailInfo.creator.action);}}><ComicCover cover={detailInfo.creator.avatar} comicId={comic.id} source={source} images={onlineImages} width={40} height={40}/><Text style={[styles.itemTitle,darkTheme&&{color:detailColors.text}]}>{detailInfo.creator.name}</Text></Pressable>}{detail.chapters.length>0&&<Button dark={darkTheme} label={retryUntilSuccess?'下载失败持续重试：开':'下载失败持续重试：关'} onPress={toggleRetryUntilSuccess}/>} {detail.chapters.length>0&&<Button dark={darkTheme} label={downloadProgress || '下载全部章节'} disabled={busy} onPress={()=>downloadAll(detail.chapters)}/>} {detail.chapters.length>0&&<Button dark={darkTheme} label={selectingDownloads?'取消选择':'选择章节'} disabled={busy} onPress={()=>{if(!selectingDownloads){const permission=downloadPermission(detail.normal);if(!permission.allowed){setError(permission.reason);return;}}setSelectingDownloads(!selectingDownloads);setSelectedDownloadIds(new Set());}}/>}<View style={styles.row}><Text style={[styles.section,styles.flex,darkTheme&&{color:detailColors.text}]}>章节 · {detail.chapters.length} 话</Text><Button dark={darkTheme} label={detailReversed?'倒序':'正序'} onPress={()=>setDetailReversed(value=>!value)}/></View></View>} ListEmptyComponent={detail.chapters.length===0?<Text style={[styles.hint,darkTheme&&{color:detailColors.secondary}]}>暂无章节</Text>:undefined} ListFooterComponent={<View>{detailRecommendations(detail.normal).length>0&&<View style={{paddingTop:18,gap:12}}><Text style={[styles.section,{fontWeight:'800'},darkTheme&&{color:detailColors.text}]}>相关推荐</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingVertical:6}}>{detailRecommendations(detail.normal).map((item,index)=><ComicGridCard key={`${item.source}-${item.id}-${index}`} cover={item.cover} comicId={item.id} title={item.title} source={item.source||source} images={item.source&&item.source!==source?null:onlineImages} width={recommendationCardWidth(physicalScreen.width,physicalScreen.height)} onPress={()=>openRecommended(item)}/>)}</ScrollView></View>}{runtime&&runtimeSource===source&&<DetailPreview ref={detailPreviewRef} key={`${source}-${comic.id}`} plugin={runtime.plugin} comicId={comic.id} normal={detail.normal} requestExtern={detail.requestExtern} renderItem={(item,width)=><ComicCover cover={item} comicId={comic.id} source={source} images={onlineImages} chapterId="preview" resizeMode="contain" width={width} height={width/.72} borderRadius={8} onPreview={openImagePreview}/>}/>}</View>} renderSectionHeader={({section})=>detailGroups.length>1?<View style={[styles.row,{backgroundColor:detailColors.background}]}><Button dark={darkTheme} label={`${collapsedDetailGroups.has(section.title)?'▸':'▾'} ${section.title||'未分组'} · ${section.items.length} 话`} onPress={()=>setCollapsedDetailGroups(previous=>{const next=new Set(previous);if(next.has(section.title))next.delete(section.title);else next.add(section.title);return next;})}/>{downloadPermission(detail.normal).allowed&&<Button dark={darkTheme} label="下载本组" disabled={busy} onPress={()=>downloadAll(section.items.map(item=>item.chapter))}/>}</View>:null} renderItem={({item:{chapter,index},index:rowIndex,section})=>{const task=taskFor(chapter),downloaded=isChapterDownloadedInIds(detailDownloadedIds,chapter),label=downloaded?'删除下载':task?.state==='downloading'?`取消 ${task.done}/${task.total}`:task?.state==='queued'?'取消排队':task?.state==='cancelling'?'清理中':task?.state==='failed'?(task.cancelRequested?'重试清理':'重试下载'):'下载';return <DetailChapterRow isRead={hasReadChapter(breezeStorage,source,comic.id,chapter.id)} dark={darkTheme} status={downloaded?'downloaded':task?.state==='downloading'?'downloading':task?.state==='queued'||task?.state==='cancelling'?'queued':task?.state==='failed'?'failed':'available'} progress={task&&task.total>0?task.done/task.total:undefined} number={detailReversed?section.items.length-rowIndex:rowIndex+1} title={chapter.name} selected={selectedDownloadIds.has(chapter.id)} selecting={selectingDownloads} disabled={busy} actionLabel={label} actionDisabled={busy||task?.state==='cancelling'} onOpen={()=>{if(selectingDownloads){setSelectedDownloadIds(previous=>{const next=new Set(previous);if(next.has(chapter.id))next.delete(chapter.id);else next.add(chapter.id);return next;});}else openChapter(index);}} onLongPress={()=>{const permission=downloadPermission(detail.normal);if(!permission.allowed){setError(permission.reason);return;}setSelectingDownloads(true);setSelectedDownloadIds(new Set([chapter.id]));}} onAction={()=>{if(downloaded)deleteDetailChapters([chapter],true);else if(task&&task.state!=='failed')cancelDownload(task);else downloadAll([chapter]);}}/>;}}/> }
    {((screen==='detail'&&!!detail&&!selectingDownloads)||(screen==='offlineDetail'&&!!offlineComic&&offlineSelection===null))&&<DetailFloatingReadButton dark={darkTheme} leftHand={leftHandMode} hasHistory={!!history} disabled={busy||(screen==='detail'?!detail?.chapters.length:!canReadOffline)} bottomInset={readerSafeInsets.bottom} leftInset={readerSafeInsets.left} rightInset={readerSafeInsets.right} onPress={screen==='detail'?startOnlineRead:startOfflineRead}/>}
    <ChapterSelectionBar english={locale==='en_US'} cancelLabel={taskLabels.download.cancelDownload} onCancelDownloads={cancelTargets.length?cancelSelectedDownloads:undefined} bottomInset={readerSafeInsets.bottom} visible={screen==='offlineDetail'?offlineSelection!==null:screen==='detail'&&selectingDownloads} dark={darkTheme} count={screen==='offlineDetail'?offlineSelection?.count??0:selectedDownloadIds.size} total={screen==='offlineDetail'?offlineSelection?.total??0:detail?.chapters.length??0} busy={busy} onCancel={()=>{if(screen==='offlineDetail')offlineChapterList.current?.back();else{setSelectingDownloads(false);setSelectedDownloadIds(new Set());}}} onToggleAll={()=>{if(screen==='offlineDetail')offlineChapterList.current?.toggleAll();else if(detail)setSelectedDownloadIds(selectedDownloadIds.size===detail.chapters.length?new Set():new Set(detail.chapters.map(chapter=>chapter.id)));}} onDownload={()=>downloadAll(downloadableSelected)} onDelete={()=>{if(screen==='offlineDetail')offlineChapterList.current?.deleteSelected();else deleteDetailChapters(selectedDetailChapters,false);}} canDownload={screen==='detail'&&downloadableSelected.length>0} canDelete={screen==='offlineDetail'?(offlineSelection?.count??0)>0:deletableSelected.length>0}/>
    {!!error&&<Text accessibilityRole="alert" style={[styles.error,darkTheme&&{color:detailColors.error}]}>{error}</Text>}{loadingPolicy.showLoading&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={[styles.hint,darkTheme&&{color:detailColors.secondary}]}>加载中…</Text></View>}
  </SafeAreaView></ReaderFontContext.Provider>;
  const detailListContents=new Map<number,React.ReactNode>(detailLists.map(entry=>[entry.id,<SafeAreaView key={entry.id} style={styles.root} edges={['top','bottom']}><Header title={entry.tab.title||'漫画列表'} back={back} action={entry.tab.filter?{label:'筛选',disabled:!detailFilterReady[entry.id],onPress:()=>detailSceneRefs.current.get(entry.id)?.openFilter()}:undefined}/>{runtime&&runtimeSource===source&&<PluginScene detailLayout={detailLayout} ref={instance=>{if(instance)detailSceneRefs.current.set(entry.id,instance);else detailSceneRefs.current.delete(entry.id);}} filterInHeader onFilterReady={detailFilterCallbacks.get(entry.id)} plugin={runtime.plugin} tab={entry.tab} onLogin={error=>{if(screenRef.current==='detailList'&&activeDetailList.current===entry.id&&error instanceof PluginUnauthorizedError)openPluginLogin('detailList')}} renderItem={(item,targetId,width=128)=><View style={{marginBottom:detailLayout?8:15}}>{detailLayout?<ComicDetailRow item={item} source={source} images={onlineImages} width={width} onPress={()=>openDetail(item.id,item.title,'detailList',object(item.data.extern),targetId)}/>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={source} images={onlineImages} width={width} onPress={()=>openDetail(item.id,item.title,'detailList',object(item.data.extern),targetId)}/>}</View>}/>}{!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}{loadingPolicy.showLoading&&<View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}</SafeAreaView>]));
  useLayoutEffect(()=>{detailListRouteBridge.publish({contents:detailListContents,activeId:screen==='detailList'?activeDetailList.current:null,beforeRemove:cancelPendingSearchFlow,onBack:back});});
  useEffect(()=>()=>{detailListRouteBridge.clear();detailListNavigation.reset();searchFlowNavigation.reset();},[]);
  const desiredDetailDepth=screen==='detail'?detailDepthForNavigation(recommendationBack.current.length,detailSearchBack.current.length,offlineSearchParent.current!==null):1;
  useLayoutEffect(()=>{detailRouteBridge.publish({content:screen==='detail'||screen==='offlineDetail'?detailContent:null,active:screen==='detail'||screen==='offlineDetail',depth:desiredDetailDepth,onBack:back});});
  useLayoutEffect(()=>{if(detailHomePending.current&&screen!=='detail'&&screen!=='offlineDetail'){detailHomePending.current=false;navigation.popToTop();}},[screen,navigation]);
  useEffect(()=>()=>{detailRouteBridge.clear();detailNavigation.reset();},[]);
  useEffect(()=>{const state=navigation.getState(),routes=state.routes.map(route=>route.name),top=state.routes[state.index]?.name;if(searchFlowNavigation.isOpening()||searchFlowNavigation.isLeaving())return;if(restoringSearchParent.current&&top==='SearchFlow')return;if(detailListNavigation.waiting(state,screen,detailLists.map(entry=>entry.id)))return;if(detailListNavigation.takeQueuedBack()){back();return;}if(detailNavigation.waiting(state,screen==='detail'||screen==='offlineDetail'))return;const listAction=detailListRouteAction(screen,detailLists.map(entry=>entry.id),detailListRouteIds,top);if(listAction.kind==='pop')return;const action=detailRouteAction(screen,routes,top,desiredDetailDepth);if(action==='push')navigation.push('Detail');else if(action==='pop')navigation.goBack();},[screen,topRoute,detailRouteCount,desiredDetailDepth,detailLists,detailListRouteIds,navigation]);
  useEffect(()=>{if(detailListNavigation.waiting(navigation.getState(),screen,detailLists.map(entry=>entry.id)))return;if(detailListNavigation.takeQueuedBack()){back();return;}const action=detailListRouteAction(screen,detailLists.map(entry=>entry.id),detailListRouteIds,topRoute);if(action.kind==='push')navigation.push('DetailList',{id:action.id});else if(action.kind==='pop')navigation.goBack();},[screen,topRoute,detailLists,detailListRouteIds,navigation]);
  useImplicitSearchFlow({screen,top:topRoute,flowPresent:searchFlowPresent,pendingId:pendingSearchFlow.current,aggregateResultPresent,aggregateResultOpen:aggregateResultOpen.current,onOpen:()=>{if(!searchOrigin)setSearchOrigin(lastMainScreen.current);navigation.push('SearchFlow',{id:++searchFlowSequence.current});}});
  useEffect(()=>{const result=searchFlowNavigation.observe(navigation.getState(),screen);if(result==='waiting')return;if(result==='ready')pendingSearchFlow.current=null;if(searchFlowNavigation.takeQueuedBack()){back();return;}const action=searchFlowAction({screen,searchOrigin,top:topRoute,restoringParent:restoringSearchParent.current,pendingId:pendingSearchFlow.current});if(action==='pop')navigation.goBack();else if(action==='push'&&pendingSearchFlow.current!==null){const id=pendingSearchFlow.current;pendingSearchFlow.current=null;navigation.push('SearchFlow',{id});}},[screen,searchOrigin,topRoute,navigation]);
  const settingsPanel=<ReaderSettingsSheet allowComic={screen==='reader'} leftInset={readerSafeInsets.left} rightInset={readerSafeInsets.right} bottomInset={readerSafeInsets.bottom} dark={darkTheme} visible={readerSettingsOpen} onClose={()=>setReaderSettingsOpen(false)} tab={readerSettingsTab} onTabChange={tab=>{setReaderSettingsTab(tab);setPreferenceScope(tab==='comic'?'comic':'global');}}>{readerSettingsOpen&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{readerSettingsTab==='comic'&&hasComicPreference(breezeStorage,preferenceSource,comic.id)&&<ReaderSettingButton label="跟随全局" onPress={()=>{readerEvents.advance();streamSeed.current=streamPosition.current?remapStreamPosition(streamPosition.current,doublePage,globalDoublePage,leadingBlank,globalLeadingBlank,readerChapters,globalShowCards):null;setResumePage(currentReaderPage.current);if(!globalShowCards)setReaderTransition(false);clearComicPreference(breezeStorage,preferenceSource,comic.id);setPreferenceVersion(value=>value+1);}}/>}{(readerSettingsTab==='read'||readerSettingsTab==='comic')&&<><ReaderSettingChoices title="阅读模式" value={editReadMode} options={[{value:'column',label:'条漫'},{value:'ltr',label:'单页式（从左到右）'},{value:'rtl',label:'单页式（从右到左）'}]} onChange={value=>changeReaderSetting('mode',value)}/><ReaderSettingSwitch title="显示状态栏" subtitle="阅读时保留顶部状态栏，仅隐藏底部导航栏" value={editKeepStatusBar} onChange={value=>{breezeStorage.set('reader:showStatusBar',String(value));setKeepStatusBar(value);}}/><ReaderSettingSwitch title="双页阅读" subtitle="在当前阅读模式中启用双页并排" value={editDoublePage} onChange={value=>changeReaderSetting('double',value)}/>{editDoublePage&&editReadMode!=='column'&&<ReaderSettingSwitch title="双页无缝" subtitle="左右各占一半宽度，按图片比例独立显示并消除中间留白" value={editSeamless} onChange={value=>{if(preferenceScope==='comic')updateComicPreference({doublePageSeamless:value});else{breezeStorage.set('reader:doublePageSeamless',String(value));setDoublePageSeamless(value);}}}/>} {editDoublePage&&<ReaderSettingSwitch title="首页留白" subtitle="在每章最前插入一页空白，使配对整体错一位" value={editLeadingBlank} onChange={value=>changeReaderSetting('leadingBlank',value)}/>}{readerSettingsTab==='comic'&&<ReaderSettingSwitch title="章节衔接卡片" subtitle="在章节之间显示过渡卡片，关闭后直接衔接下一话内容" value={editShowCards} onChange={changeChapterCards}/>}</>}{readerSettingsTab==='read'&&<>{screen==='reader'&&!offlineMode&&<ReaderSettingButton label={retryUntilSuccess?'下载持续重试：开':'下载持续重试：关'} onPress={toggleRetryUntilSuccess}/>} {screen==='reader'&&!offlineMode&&<ReaderSettingButton label={taskFor(detail!.chapters[chapterIndex])?.state==='downloading'?'取消本章下载':taskFor(detail!.chapters[chapterIndex])?.state==='queued'?'取消排队':taskFor(detail!.chapters[chapterIndex])?.state==='cancelling'?'清理中':taskFor(detail!.chapters[chapterIndex])?.state==='failed'?(taskFor(detail!.chapters[chapterIndex])?.cancelRequested?'重试清理':'重试下载'):'下载本章'} disabled={busy||taskFor(detail!.chapters[chapterIndex])?.state==='cancelling'} onPress={saveOffline}/>}<ReaderSettingChoices title="系统模式" value={appThemeMode} options={[{value:'light',label:'浅色模式'},{value:'dark',label:'深色模式'},{value:'system',label:'跟随系统'}]} onChange={value=>{saveAppThemeMode(breezeStorage,value);setAppThemeMode(value);}}/><ReaderSettingChoices title="阅读背景" value={editDisplay.background} options={[{value:'auto',label:'自动'},{value:'black',label:'黑色'},{value:'white',label:'白色'},{value:'grey',label:'灰色'}]} onChange={background=>updateDisplay({background})}/>{preferenceScope==='global'&&<><ReaderSettingSwitch title="横屏阅读" subtitle="阅读时切换为横屏，离开后恢复原来的方向" value={readerOrientation==='landscape'} onChange={value=>{const mode=value?'landscape':'portrait';breezeStorage.set('reader:orientation',mode);setReaderOrientation(mode);}}/></>}{preferenceScope==='global'&&<ReaderSettingButton label={globalNotchAdaptation?'关闭异形屏适配':'开启异形屏适配'} onPress={()=>{const value=!globalNotchAdaptation;breezeStorage.set('reader:notchAdaptation',String(value));setNotchAdaptation(value);}}/>}{preferenceScope==='global'&&<ReaderSettingSwitch title="横屏自动双页" subtitle="横屏时自动切换为双页，竖屏时自动切换回单页" value={editAutoDoubleLandscape} onChange={value=>{breezeStorage.set('reader:autoDoubleLandscape',String(value));setAutoDoubleLandscape(value);}}/>}{preferenceScope==='global'&&<></>}{preferenceScope==='global'&&<ReaderSettingButton label={leftHandMode?'关闭左手模式':'开启左手模式'} onPress={()=>{const value=!leftHandMode;breezeStorage.set('reader:leftHandMode',String(value));setLeftHandMode(value);}}/>}<PreloadSettingsSection leftInset={readerSafeInsets.left} rightInset={readerSafeInsets.right} bottomInset={readerSafeInsets.bottom} settings={editPreload} onChange={updatePreload}/><ReaderSettingSwitch title="关闭翻页动画" subtitle="关闭整页翻页动画，小幅滚动动画不受影响" value={editDisplay.noAnimation} onChange={noAnimation=>updateDisplay({noAnimation})}/><ReaderSettingSwitch title="章节衔接卡片" subtitle="在章节之间显示过渡卡片，关闭后直接衔接下一话内容" value={editShowCards} onChange={changeChapterCards}/><ReaderSettingSwitch title="墨水屏优化（仅横向）" subtitle="翻页后先白屏再显示图片" value={editDisplay.einkOptimization} onChange={einkOptimization=>updateDisplay({einkOptimization})}/>{preferenceScope==='global'&&<ReaderSettingButton label={einkSettings.enabled?'关闭墨水屏模式':'开启墨水屏模式'} onPress={()=>updateEink({enabled:!einkSettings.enabled})}/>}{preferenceScope==='global'&&einkSettings.enabled&&<><ReaderSettingButton label={einkSettings.refreshMode==='none'?'刷新 关闭':einkSettings.refreshMode==='whiteFlash'?'刷新 白闪':'刷新 黑白闪'} onPress={()=>updateEink({refreshMode:einkSettings.refreshMode==='none'?'whiteFlash':einkSettings.refreshMode==='whiteFlash'?'fullFlash':'none'})}/><ReaderSettingButton label={einkSettings.showRefreshButton?'隐藏刷新按钮':'显示刷新按钮'} onPress={()=>updateEink({showRefreshButton:!einkSettings.showRefreshButton})}/><ReaderSettingButton label={einkSettings.noScrollBounce?'开启边界回弹':'关闭边界回弹'} onPress={()=>updateEink({noScrollBounce:!einkSettings.noScrollBounce})}/><ReaderSettingButton label={einkSettings.noLoadingSpinner?'图片加载不转圈':'图片加载转圈'} onPress={()=>updateEink({noLoadingSpinner:!einkSettings.noLoadingSpinner})}/></>}<ReaderSettingSwitch title="阅读滤镜（仅深色模式）" subtitle="仅在阅读界面生效，可降低夜间阅读亮度" value={editDisplay.filterEnabled} onChange={filterEnabled=>updateDisplay({filterEnabled})}/><ReaderSettingSwitch title="两侧留白" subtitle="自定义左右留白比例" value={editDisplay.sidePadding} onChange={sidePadding=>updateDisplay({sidePadding})}/></>}{(readerSettingsTab==='read'||readerSettingsTab==='comic')&&<AutoReadSettingsSection settings={editAutoSettings} onChange={updateAutoSettings} hidden={chapterPicker||!!fullImage}/>}{(readerSettingsTab==='gesture'||readerSettingsTab==='comic')&&<><ReaderSettingChoices title="翻页模式" value={editTapMode} options={[{value:'fullScreen',label:'全屏模式'},{value:'leftHand',label:'左手模式'},{value:'rightHand',label:'右手模式'}]} onChange={value=>{if(preferenceScope==='comic')updateComicPreference({tapMode:value});else{breezeStorage.set('reader:tapMode',value);setTapMode(value);}}}/></>}{readerSettingsTab==='gesture'&&<><ReaderSettingSwitch title="条漫点击翻动" subtitle="条漫模式下点击上方或下方翻动，中央打开操作栏" value={editTapInColumn} onChange={value=>{breezeStorage.set('reader:tapInColumn',String(value));setTapInColumn(value);}}/><ReaderSettingSwitch title="双击缩放" subtitle="双击图片可在缩放和还原之间切换" value={editDoubleTapMode==='zoom'} onChange={enabled=>{const value=enabled?'zoom':'off';breezeStorage.set('reader:doubleTap',value);setDoubleTapMode(value);}}/><ReaderSettingSwitch title="双击打开操作栏" subtitle="双击页面打开操作栏，与双击缩放互斥" value={editDoubleTapMode==='menu'} onChange={enabled=>{const value=enabled?'menu':'off';breezeStorage.set('reader:doubleTap',value);setDoubleTapMode(value);}}/></>}</View>}{readerSettingsOpen&&readerSettingsTab==='info'&&<View style={[styles.autoOptions,darkTheme&&{backgroundColor:'#2b2930'}]}><Text style={{fontSize:16,fontWeight:'700',color:darkTheme?'#e6e0e9':'#25212a'}}>信息项显示</Text><ReaderSettingSwitch title="页数" subtitle="显示当前页/总页数" value={editInfoSettings.showPage} onChange={showPage=>updateInfo({showPage})}/><ReaderSettingSwitch title="网络状态" subtitle="Linux 下可能不准确" value={editInfoSettings.showNetwork} onChange={showNetwork=>updateInfo({showNetwork})}/><ReaderSettingSwitch title="电量" subtitle="默认关闭，可按需开启" value={editInfoSettings.showBattery} onChange={showBattery=>updateInfo({showBattery})}/><ReaderSettingSwitch title="时间" subtitle="显示当前时间" value={editInfoSettings.showTime} onChange={showTime=>updateInfo({showTime})}/>{!editInfoSettings.showPage&&!editInfoSettings.showNetwork&&!editInfoSettings.showBattery&&!editInfoSettings.showTime&&<Text style={{color:darkTheme?'#cac4d0':'#625b71',paddingVertical:8}}>当前已全部关闭，阅读页中的信息条会完全隐藏。</Text>}<ReaderSettingChoices title="信息条位置" value={editInfoSettings.vertical} options={[{value:'top',label:'顶部'},{value:'bottom',label:'底部'}]} onChange={vertical=>updateInfo({vertical})}/>{editInfoSettings.vertical==='top'&&<ReaderSettingSwitch title="显示在状态栏" subtitle="开启后，顶部信息条会进入系统状态栏区域" value={editInfoSettings.topInStatusBar} onChange={topInStatusBar=>updateInfo({topInStatusBar})}/>}<ReaderSettingChoices title="横向位置" value={editInfoSettings.horizontal} options={[{value:'left',label:'左侧'},{value:'center',label:'居中'},{value:'right',label:'右侧'}]} onChange={horizontal=>updateInfo({horizontal})}/><AutoReadOption hidden={chapterPicker||!!fullImage} label="边距" disabled={editInfoSettings.horizontal==='center'} value={editInfoSettings.edge} min={0} max={48} step={1} onChange={edge=>updateInfo({edge})}/>{editInfoSettings.horizontal==='center'&&<Text style={{color:darkTheme?'#cac4d0':'#625b71',paddingVertical:8}}>横向在中间时，边缘间距不会生效。</Text>}<Text style={{fontSize:16,fontWeight:'700',color:darkTheme?'#e6e0e9':'#25212a'}}>信息条样式</Text><AutoReadOption hidden={chapterPicker||!!fullImage} label="透明度 %" value={editInfoSettings.opacity} min={20} max={100} step={1} onChange={opacity=>updateInfo({opacity})}/><AutoReadOption hidden={chapterPicker||!!fullImage} label="字体大小" value={editInfoSettings.fontSize} min={10} max={20} step={1} onChange={fontSize=>updateInfo({fontSize})}/></View>}{readerSettingsTab==='read'&&einkSettings.enabled&&<View style={[styles.autoOptions,darkTheme&&{backgroundColor:'#2b2930'}]}><AutoReadOption hidden={chapterPicker||!!fullImage} label="每多少页刷新（0 为关闭）" value={einkSettings.autoRefreshTurns} min={0} max={50} step={1} onChange={autoRefreshTurns=>updateEink({autoRefreshTurns})}/></View>}{readerSettingsTab==='read'&&editDisplay.einkOptimization&&<View style={[styles.autoOptions,darkTheme&&{backgroundColor:'#2b2930'}]}><AutoReadOption hidden={chapterPicker||!!fullImage} label="墨水屏延迟 ms" value={editDisplay.einkDelayMs} min={50} max={500} step={10} onChange={einkDelayMs=>updateDisplay({einkDelayMs})}/></View>}{readerSettingsTab==='read'&&editDisplay.filterEnabled&&<View style={[styles.autoOptions,darkTheme&&{backgroundColor:'#2b2930'}]}><AutoReadOption hidden={chapterPicker||!!fullImage} label="暗色滤镜 %" value={editDisplay.filterOpacityPercent} min={0} max={100} step={1} onChange={filterOpacityPercent=>updateDisplay({filterOpacityPercent})}/></View>}{readerSettingsTab==='read'&&editDisplay.sidePadding&&<View style={[styles.autoOptions,darkTheme&&{backgroundColor:'#2b2930'}]}><AutoReadOption hidden={chapterPicker||!!fullImage} label="两侧边距 %" value={editDisplay.paddingPercent} min={0} max={30} step={1} onChange={paddingPercent=>updateDisplay({paddingPercent})}/></View>}</ReaderSettingsSheet>;
  const readerContent=<ReaderFontContext.Provider value={readerFontLoaded}><SafeAreaView style={styles.root} edges={screen==='reader'?(keepStatusBar?['top']:[]):['top','bottom']}>
    {screen==='reader'&&<StatusBar hidden={hideReaderStatusBar(true,menuVisible,keepStatusBar)} barStyle={darkTheme?'light-content':'dark-content'} animated={!einkSettings.enabled} />}
    {screen==='reader' && snapshot && images && (offlineMode ? !!offlineComic : !!detail) && <View accessibilityElementsHidden={!!fullImage} importantForAccessibility={fullImage?'no-hide-descendants':'auto'} style={[styles.reader,{backgroundColor:background}]}>{readMode==='column'?<ReaderPages key={`${comic.id}-${streamEpoch}-${readMode}-${doublePage}-${leadingBlank}-${showCards}-${jumpEpoch}`} showCards={showCards} snapshot={snapshot} chapterIndex={chapterIndex} catalog={readerChapters} loadNext={loadStreamChapter} comicId={comic.id} images={images} readyImages={readyImages} notchAdaptation={notchAdaptation} keepStatusBar={keepStatusBar} noLoadingSpinner={einkSettings.enabled&&einkSettings.noLoadingSpinner} streamSeed={streamSeed.current} onStream={captureStream} prefetchStatus={chapterPrefetchStatus} initialPage={resumePage} onPage={savePage} onOpenImage={openReaderImage} doublePage={doublePage} leadingBlank={leadingBlank} autoRead={autoRead&&!autoPaused} autoReadBlocked={menuVisible||chapterPicker||!!fullImage||busy} autoInterval={autoSettings.columnMs} autoDistance={autoSettings.distancePercent} autoSmooth={autoSettings.smooth} display={display} background={background} filterOpacity={filterOpacity} onBoundary={navigateBoundary} tapMode={tapMode} tapInColumn={tapInColumn} doubleTapMode={doubleTapMode} doubleTapMenuEnabled={doubleTapSettings.menuEnabled} menuVisible={menuVisible} offlineOnly={offlineMode} onToggleMenu={()=>setMenuVisible(value=>!value)} onHideMenu={()=>setMenuVisible(false)} footer={<></>}/>:<><HorizontalReader key={`${comic.id}-${streamEpoch}-${readMode}-${doublePage}-${leadingBlank}-${showCards}-${jumpEpoch}`} showCards={showCards} snapshot={snapshot} chapterIndex={chapterIndex} catalog={readerChapters} loadNext={loadStreamChapter} comicId={comic.id} images={images} readyImages={readyImages} noLoadingSpinner={einkSettings.enabled&&einkSettings.noLoadingSpinner} streamSeed={streamSeed.current} onStream={captureStream} prefetchStatus={chapterPrefetchStatus} noScrollBounce={einkSettings.enabled&&einkSettings.noScrollBounce} initialPage={resumePage} mode={readMode} doublePage={doublePage} leadingBlank={leadingBlank} doublePageSeamless={doublePageSeamless} onPage={savePage} onOpenImage={openReaderImage} autoRead={autoRead&&!autoPaused} autoReadBlocked={menuVisible||chapterPicker||!!fullImage||busy} autoInterval={autoSettings.pageMs} display={display} background={background} filterOpacity={filterOpacity} onBoundary={navigateBoundary} tapMode={tapMode} doubleTapMode={doubleTapMode} doubleTapMenuEnabled={doubleTapSettings.menuEnabled} menuVisible={menuVisible} offlineOnly={offlineMode} onToggleMenu={()=>setMenuVisible(value=>!value)} onHideMenu={()=>setMenuVisible(false)}/></>}<ReaderChrome visible={menuVisible} covered={chapterPicker||!!fullImage} instant={einkSettings.enabled} title={snapshot.epName||comic.title} back={back} dark={darkTheme} english={locale==='en_US'} windowTop={readerSafeInsets.top} topInset={keepStatusBar?0:readerSafeInsets.top} leftInset={readerSafeInsets.left} rightInset={readerSafeInsets.right} onHide={()=>setMenuVisible(false)}><ReaderControlBar english={locale==="en_US"} bottomInset={readerSafeInsets.bottom} dark={darkTheme} busy={busy} hasPrevious={chapterIndex>0} hasNext={chapterIndex<chapterCount-1} onPrevious={()=>confirmChapterJump('previous')} onNext={()=>confirmChapterJump('next')} onHome={()=>{selectMainTab('home');}} onChapters={()=>setChapterPicker(true)} onSettings={()=>{setReaderSettingsTab('read');setPreferenceScope('global');setReaderSettingsOpen(true);}}><ReaderPageSlider english={locale==="en_US"} dark={darkTheme} key={`${comic.id}-${chapterIndex}`} onPreview={setSliderPreview} hidden={chapterPicker||!!fullImage||readerSettingsOpen} count={slotCount} totalPages={snapshot.docs.length} doublePage={doublePage} leadingBlank={leadingBlank} slot={slotForStoredPage(currentReaderPage.current,doublePage,leadingBlank,slotCount)} inverted={readMode==='rtl'} onJump={jumpToSlot}/></ReaderControlBar></ReaderChrome>{!menuVisible&&!chapterPicker&&<ReaderInfoOverlay rootHasTopInset={keepStatusBar} settings={infoSettings} page={Math.max(1,currentReaderPage.current-1)} total={snapshot.docs.length} transition={readerTransition}/>}{einkSettings.enabled&&einkSettings.refreshMode!=='none'&&einkSettings.showRefreshButton&&!chapterPicker&&!fullImage&&<Pressable accessibilityRole="button" accessibilityLabel="墨水屏立即刷新" onPress={refreshEink} style={[styles.autoPause,floatingReaderControlPlacement(leftHandMode,menuVisible,readerSafeInsets.bottom,'refresh')]}><Text style={styles.buttonText}>刷新</Text></Pressable>}{autoRead&&!autoSettings.hidePause&&!chapterPicker&&<Pressable accessibilityRole="button" accessibilityLabel={autoPaused?'继续自动阅读':'暂停自动阅读'} onPress={()=>setAutoPaused(value=>!value)} style={[styles.autoPause,floatingReaderControlPlacement(leftHandMode,menuVisible,readerSafeInsets.bottom,'auto')]}><Text style={styles.buttonText}>{autoPaused?'继续':'暂停'}</Text></Pressable>}{sliderPreview!==null&&!chapterPicker&&!fullImage&&<View pointerEvents="none" accessibilityLabel={`跳转到第 ${sliderPreview} 页`} style={{position:'absolute',top:0,bottom:0,left:0,right:0,alignItems:'center',justifyContent:'center'}}><View style={{backgroundColor:'rgba(0,0,0,0.65)',borderRadius:10,paddingHorizontal:36,paddingVertical:18}}><Text style={{color:'#fff',fontSize:60}}>{sliderPreview}</Text></View></View>}{chapterPicker&&<ChapterPicker reversed={pickerReverse} onReverse={setPickerReverse} leftInset={readerSafeInsets.left} rightInset={readerSafeInsets.right} bottomInset={readerSafeInsets.bottom} dark={darkTheme} chapters={readerChapters} current={chapterIndex} onSelect={index=>navigateChapter(index)} onClose={()=>setChapterPicker(false)}/>}</View>}
    {screen==='reader'&&einkFlash.color&&<View accessibilityLabel="墨水屏刷新中" style={{position:'absolute',top:0,bottom:0,left:0,right:0,zIndex:200,elevation:200,backgroundColor:einkFlash.color}}/>}
  </SafeAreaView></ReaderFontContext.Provider>;
  useLayoutEffect(()=>{readerRouteBridge.publish({content:screen==='reader'?readerContent:null,active:screen==='reader',onBack:back});});
  useEffect(()=>()=>{readerRouteBridge.clear();readerNavigation.reset();},[]);
  useEffect(()=>{const result=readerNavigation.observe(navigation.getState(),screen);if((result==='ready'||result==='left')&&readerNavigation.takeQueuedBack())back();},[topRoute,screen,back,navigation]);
  const mainTabs=<MainTabRoutes locale={locale} visibleTabs={shownTabs} legacy={legacyNavigation} instant={einkSettings.enabled&&einkSettings.noRouteTransition} bottomInset={readerSafeInsets.bottom} dark={darkTheme&&(screen==='home'||screen==='cloudFavorites'||screen==='favorites'||screen==='history'||screen==='downloads'||screen==='discover'||screen==='more')} selected={rootTab} onSelect={selectMainTab} bridge={mainTabBridge}
   home={<View style={[styles.flex,{backgroundColor:themeColors.bg}]}>{screen==='home'&&!homeRuntime&&<View style={{flex:1}}><Header dark={darkTheme} title={currentSourceName||'首页'}/><View style={{flex:1,alignItems:'center',justifyContent:'center',gap:12}}>{sourceLoading||defaultSourceLoading?<ActivityIndicator/>:<><Text style={styles.hint}>{sourceError||defaultSourceError||'暂无可用图源，请先安装图源'}</Text><Button label="图源管理" onPress={()=>openPluginManager()}/><Button label="切换图源" onPress={()=>setSourceSelectorOpen(true)}/><Button label="重试" onPress={()=>{if(defaultSourceError)setDefaultSourceAttempt(value=>value+1);else setSourceRevision(value=>value+1);}}/></>}</View></View>}{homeVisited&&homeRuntime&&<View style={{flex:1,display:screen==='home'?'flex':'none'}}><PluginHomeView dark={darkTheme} detailLayout={detailLayout} ref={homeRef} plugin={homeRuntime.plugin} active={screen==='home'&&mainFocused} sourceName={sourceOptions.find(item=>item.id===homeSource)?.name||homeSource} onBack={back} onChooseSource={()=>setSourceSelectorOpen(true)} onOpenSearch={()=>openMainSearch(()=>{setSingleSearchInput(false);homeSearchAutoFocus.current=true;setKeyword('');searchExtern.current={};aggregateSelection.current=null;aggregateHomeParent.current=null;setSearchOrigin('home');setHomeSearchInput(true);setSearchResultFromInput(false);setResults(null);setFailedSearch(null);setScreen('search');})} onLogin={error=>{if(error instanceof PluginUnauthorizedError)openPluginLogin('home')}} onOpen={(id,title,extern)=>openDetail(id,title,'home',extern)} onWeb={page=>{navigation.push('DiscoverWeb',page);}} onCloud={()=>{setCloudFavoriteOrigin('home');setCloudFavoriteVisited(true);navigateMainScreen('cloudFavorites');}} onSearch={(value,extern)=>openMainSearch(()=>{setKeyword(value);lastSearch.current=value;rememberSearch(value,false);searchExtern.current=extern;setSearchOrigin('home');setHomeSearchInput(false);setSearchResultFromInput(false);setResults(null);setFailedSearch(null);setScreen('search');performSearch(homeRuntime.plugin,makeSearchAttempt(1,false,value,extern));})} renderCard={(item,onPress,width,square)=>square?<Pressable accessibilityRole="button" style={{width}} onPress={onPress}><View style={{borderRadius:10,overflow:"hidden"}}><ComicCover cover={object(item.data.cover)} comicId={item.id||item.title} source={homeSource} images={homeImages} width={width} height={width} borderRadius={10}/></View><Text numberOfLines={2} style={{fontSize:14,color:darkTheme?"#e6e0e9":"#222",marginTop:5,textAlign:"center"}}>{item.title||item.id}</Text></Pressable>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={homeSource} images={homeImages} width={width} onPress={onPress}/>} renderItem={(item,targetId,width=128)=><View style={{marginBottom:detailLayout?8:15}}>{detailLayout?<ComicDetailRow dark={darkTheme} item={item} source={homeSource} images={homeImages} width={width} onPress={()=>openDetail(item.id,item.title,'home',{},targetId)}/>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={homeSource} images={homeImages} width={width} onPress={()=>openDetail(item.id,item.title,'home',{},targetId)}/>}</View>}/></View>}</View>}
   cloud={<View style={[styles.flex,{backgroundColor:themeColors.bg}]}><Header dark={darkTheme} title="云端收藏"/>{cloudFavoriteVisited&&runtime&&runtimeSource===source&&<View style={{flex:1,display:screen==='cloudFavorites'?'flex':'none'}}><PluginHomeView dark={darkTheme} detailLayout={detailLayout} ref={cloudFavoriteRef} kind="cloud" active={screen==='cloudFavorites'&&mainFocused} plugin={runtime.plugin} onLogin={error=>{if(error instanceof PluginUnauthorizedError)openPluginLogin('cloudFavorites')}} onOpen={(id,title,extern)=>openDetail(id,title,'cloudFavorites',extern)} onWeb={page=>{navigation.push('DiscoverWeb',page);}} onSearch={(value,extern)=>openMainSearch(()=>{setKeyword(value);lastSearch.current=value;rememberSearch(value,false);searchExtern.current=extern;setSearchOrigin('cloudFavorites');setSearchResultFromInput(false);setResults(null);setFailedSearch(null);setScreen('search');performSearch(runtime.plugin,makeSearchAttempt(1,false,value,extern));})} renderCard={(item,onPress,width,square)=>square?<Pressable accessibilityRole="button" style={{width}} onPress={onPress}><View style={{borderRadius:10,overflow:"hidden"}}><ComicCover cover={object(item.data.cover)} comicId={item.id||item.title} source={source} images={onlineImages} width={width} height={width} borderRadius={10}/></View><Text numberOfLines={2} style={{fontSize:14,color:darkTheme?"#e6e0e9":"#222",marginTop:5,textAlign:"center"}}>{item.title||item.id}</Text></Pressable>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={source} images={onlineImages} width={width} onPress={onPress}/>} renderItem={(item,targetId,width=128)=><View style={{marginBottom:detailLayout?8:15}}>{detailLayout?<ComicDetailRow dark={darkTheme} item={item} source={source} images={onlineImages} width={width} onPress={()=>openDetail(item.id,item.title,'cloudFavorites',{},targetId)}/>:<ComicGridCard cover={object(item.data.cover)} comicId={item.id} title={item.title} source={source} images={onlineImages} width={width} onPress={()=>openDetail(item.id,item.title,'cloudFavorites',{},targetId)}/>}</View>}/></View>}</View>}
   shelf={<ShelfTabRoutes selected={rootTab==='shelf'?screen as ShelfTab:null} onSelect={selectShelfTab} bridge={shelfTabBridge} header={(selected,select)=><>{rootTab==='shelf'&&<ShelfTabs filterActive={filterActive} dark={darkTheme} selected={selected} expanded={shelfSearchExpanded} filterOpen={shelfFilterOpen} disabled={shelfBusy||historySelection!==null} keyword={screen==='favorites'?favoriteShelfQuery.keyword:screen==='history'?historyShelfQuery.keyword:downloadShelfQuery.keyword} onKeyword={keyword=>{if(screen==='favorites')setFavoriteShelfQuery(old=>({...old,keyword}));else if(screen==='history')setHistoryShelfQuery(old=>({...old,keyword}));else setDownloadShelfQuery(old=>({...old,keyword}));}} onExpand={()=>setShelfSearchExpanded(true)} onExit={()=>{if(screen==='favorites')setFavoriteShelfQuery(old=>({...old,keyword:''}));else if(screen==='history')setHistoryShelfQuery(old=>({...old,keyword:''}));else setDownloadShelfQuery(old=>({...old,keyword:''}));setShelfSearchExpanded(false);}} onFilter={()=>screen!=='history'||visibleSources.length?setShelfFilterOpen(true):setError('暂无可筛选的插件来源')} onSelect={select}/>}{rootTab==='shelf'&&shelfFilterOpen&&<DownloadShelfFilterDialog dark={darkTheme} history={screen==='history'} sources={screen==='downloads'?downloadSourceOptions:sourceOptions} initial={{mode:shelfMode,columns:shelfPhone?shelfDisplay.columns:undefined,sort:currentShelfQuery.sort,sources:(()=>{const selected=screen==='favorites'?[...favoriteSources]:screen==='history'?historyShelfQuery.sources:downloadShelfQuery.sources;const available=visibleSources.map(option=>option.id),matching=selected.filter(id=>available.includes(id));return matching.length?matching:available;})()}} onCancel={()=>setShelfFilterOpen(false)} onApply={value=>{setShelfDisplay(saveShelfDisplay(breezeStorage,screen==='favorites'?'favorite':screen==='downloads'?'download':'history',value.mode,value.columns));if(value.mode!=='tree'){if(screen==='favorites')setFavoritePath([]);if(screen==='downloads')setDownloadPath([]);}if(screen==='favorites'){setFavoriteShelfQuery(old=>({...old,sort:value.sort}));saveShelfSort(breezeStorage,'favorite',value.sort);setFavoriteSources(new Set(value.sources));}else if(screen==='history'){if(value.sort==='dd'||value.sort==='da'){const sort=value.sort;setHistoryShelfQuery(old=>({...old,sort,sources:value.sources}));saveShelfSort(breezeStorage,'history',sort);}}else {setDownloadShelfQuery(old=>({...old,sort:value.sort,sources:value.sources}));saveShelfSort(breezeStorage,'download',value.sort);}setShelfFilterOpen(false);}}/>}</>} favorites={screen==='favorites' && folderStore && <FavoriteShelfView leftHand={leftHandMode} english={locale==='en_US'} backAction={shelfBackAction} onRefresh={()=>{try{setFavoriteEntries(favoriteStore.list());}catch(e){setError(message(e));}}} instant={einkSettings.enabled} renderFolderCover={(item,width,height)=>{const comic=favoriteListItem(item);return <ComicCover cover={object(comic.data.cover)} comicId={comic.id} source={item.source} images={item.source===source?onlineImages:null} width={width} height={height} borderRadius={6}/>;}} displayMode={shelfDisplay.favorite} dark={darkTheme} headerControls onBusyChange={setShelfBusy} queryState={favoriteShelfQuery} onQueryState={setFavoriteShelfQuery} onSortChange={sort=>saveShelfSort(breezeStorage,'favorite',sort)} store={folderStore} items={favoriteEntries} path={favoritePath} onPath={setFavoritePath} onOpen={item=>openStored(item,'favorites')} onError={setError} onRemoved={()=>setFavoriteEntries(favoriteStore.list())} sourceOptions={shelfSources} sourceFilter={favoriteSources} setSourceFilter={setFavoriteSources} lastRead={item=>historyStore.get(item.source,item.comicId)?.lastReadAt} detailLayout={detailLayout} columns={shelfLayout.columns} cardWidth={shelfLayout.cardWidth} renderComic={(item,onPress,onLongPress,width,selected)=>{const comic=favoriteListItem(item),images=item.source===source?onlineImages:null;return <View>{detailLayout?<ComicDetailRow showBadge={false} dark={darkTheme} item={comic} source={item.source} images={images} width={width} onPress={onPress} onLongPress={onLongPress}/>:<ComicGridCard showBadge={false} cover={object(comic.data.cover)} comicId={comic.id} title={comic.title} source={item.source} images={images} width={width} onPress={onPress} onLongPress={onLongPress}/>}{selected&&<View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderWidth:2,borderColor:'#6750a4',borderRadius:8}}/>}</View>;}}/>} history={screen==='history' && <HistoryShelfView onRefresh={()=>{try{setHistoryEntries(historyStore.list());}catch(e){setError(message(e));}}} dark={darkTheme} headerControls items={historyEntries} query={historyShelfQuery} onQuery={value=>{if(value.sort!==historyShelfQuery.sort)saveShelfSort(breezeStorage,'history',value.sort);setHistoryShelfQuery(value);}} sources={shelfSources} selection={historySelection} onSelection={setHistorySelection} onOpen={item=>openStored(item,'history')} onRemove={items=>{try{const now=new Date();for(const item of items)historyStore.remove(item.source,item.comicId,now);}finally{setHistoryEntries(historyStore.list());}}} onError={setError} columns={shelfLayout.columns} cardWidth={shelfLayout.cardWidth} detailLayout={detailLayout} renderComic={(item,onPress,onLongPress,selected)=>{const comic=historyListItem(item),images=item.source===source?onlineImages:null;return <View>{detailLayout?<ComicDetailRow dark={darkTheme} item={comic} source={item.source} images={images} width={shelfLayout.cardWidth} onPress={onPress} onLongPress={onLongPress}/>:<ComicGridCard cover={object(comic.data.cover)} comicId={comic.id} title={comic.title} source={item.source} images={images} width={shelfLayout.cardWidth} onPress={onPress} onLongPress={onLongPress}/>} {selected&&<View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderWidth:2,borderColor:'#6750a4',borderRadius:8}}/>}</View>;}}/>} downloads={screen==='downloads'&&folderStore&&<DownloadShelfView leftHand={leftHandMode} onExport={saveComicExports} english={locale==='en_US'} backAction={shelfBackAction} onRefresh={()=>{try{setDownloads(offlineLibrary.list());}catch(e){setError(message(e));}}} instant={einkSettings.enabled} renderFolderCover={(item,width,height)=>{const comic=downloadListItem(item);return <ComicCover cover={object(comic.data.cover)} comicId={comic.id} source={item.source} images={null} width={width} height={height} borderRadius={6}/>;}} displayMode={shelfDisplay.download} dark={darkTheme} headerControls onExternalImport={()=>void addExternalComic()} onImport={()=>void importComic()} onBusyChange={setShelfBusy} onDelete={async selection=>{try{await deleteDownloadShelfSelection({store:folderStore,items:downloads,selection,queue:htyfDownloadQueue,removeFiles:item=>removeHtyfComicDownloadFiles({...item,downloadRoot:`${jssdk.getDocumentDir()}/breeze/download`})});}finally{setDownloads(offlineLibrary.list());setDownloadVersion(value=>value+1);}}} queryState={downloadShelfQuery} onQueryState={value=>{if(value.sort!==downloadShelfQuery.sort)saveShelfSort(breezeStorage,'download',value.sort);setDownloadShelfQuery(value);}} sourceOptions={downloadSourceOptions} store={folderStore} items={downloads} path={downloadPath} onPath={setDownloadPath} onError={setError} columns={shelfLayout.columns} cardWidth={shelfLayout.cardWidth} detailLayout={detailLayout} lastRead={item=>historyStore.get(item.source,item.comicId)?.lastReadAt} header={downloadTasks.length?<View><Text style={styles.section}>下载任务</Text>{downloadTasks.map(task=><View key={JSON.stringify([task.source,task.comicId,task.chapter.id])} style={styles.row}><Text style={[styles.hint,styles.flex]}>{task.title} · {task.chapter.name} · {task.state==='downloading'?`下载中 ${task.done}/${task.total}`:task.state==='queued'?'排队中':task.state==='cancelling'?'清理中':`失败：${task.error}`}</Text><Button label={task.state==='failed'?(task.cancelRequested?'重试清理':'重试'):task.state==='cancelling'?'清理中':'取消'} disabled={task.state==='cancelling'} onPress={()=>task.state==='failed'?htyfDownloadQueue.retry(task):cancelDownload(task)}/>{task.state==='failed'&&!task.cancelRequested&&<Button label="移除" onPress={()=>cancelDownload(task)}/>}</View>)}</View>:undefined} onOpen={item=>openOfflineRecord(item,'downloads')} renderComic={(item,onPress,onLongPress,width,selected)=>{const comic=downloadListItem(item);return <View>{detailLayout?<ComicDetailRow dark={darkTheme} item={comic} source={item.source} images={null} width={width} onPress={onPress} onLongPress={onLongPress}/>:<ComicGridCard cover={object(comic.data.cover)} comicId={comic.id} title={comic.title} source={item.source} images={null} width={width} onPress={onPress} onLongPress={onLongPress}/>}{selected&&<View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,borderWidth:2,borderColor:'#6750a4',borderRadius:8}}/>}</View>;}}/>}/>}
   discover={<View style={styles.flex}><DiscoverHeader english={locale==='en_US'} dark={darkTheme} active={screen==='discover'&&mainFocused} onOrder={()=>setPluginOrderOpen(true)} onSearch={()=>openMainSearch(()=>{setSearchOrigin('discover');setScreen('search');})}/><DiscoverPage dark={darkTheme} english={locale==='en_US'} inspect={inspectDiscoverPlugin} plugins={discoverPlugins} onPluginSearch={id=>startDiscoverPluginAction(id,'search')} onFunction={(id,action)=>startDiscoverPluginAction(id,'action',action)} onStore={openPluginCloud} onManage={id=>startDiscoverPluginAction(id,'settings')} onToggle={(id,enabled)=>{pluginRegistry.setEnabled(id,enabled);setInstalledPlugins(pluginRegistry.list());if(!enabled&&source===id)selectSource(initialHomeSource(breezeStorage,pluginRegistry.list(),[],'',DEFAULT_SOURCE_ID));}}/></View>}
   more={<MorePage dark={darkTheme} followUpdateCount={followUpdateCount+subscriptionUnread} showBookmarks={showSearchBookmark} onDownloads={()=>navigation.push('DownloadTasks')} icon={require('./assets/app-icon.png')} onSync={()=>navigation.push('SyncSettings')} onFollows={openFollows} onBookmarks={()=>openSearchBookmarks(true)} onSettings={()=>navigation.push('GlobalSettings')} locale={locale} hasUpdate={!!pendingTag} onChangelog={openChangelog} onAbout={()=>navigation.push('About')}/>}
   />;
  return <ReaderFontContext.Provider value={readerFontLoaded}><SafeAreaView style={[styles.root,(screen==='home'||screen==='cloudFavorites'||screen==='favorites'||screen==='history'||screen==='downloads'||screen==='discover'||screen==='more')?{backgroundColor:themeColors.bg}:null]} edges={screen==='reader'?(keepStatusBar?['top']:[]):['top','bottom']}>
    {mainTabs}
    {settingsPanel}
    <PluginOrderSheet visible={pluginOrderOpen} plugins={installedPlugins} dark={darkTheme} onClose={()=>setPluginOrderOpen(false)} onApply={ids=>{try{pluginRegistry.reorder(ids);setInstalledPlugins(pluginRegistry.list());}catch(error){setError(message(error));}}} onReset={()=>{try{pluginRegistry.resetOrder();setInstalledPlugins(pluginRegistry.list());}catch(error){setError(message(error));}}}/>
    {discoverDialogContent}
    {shelfSettingsOpen&&<ShelfSortSettingsDialog values={shelfRemember} onChange={(mode:ShelfSortMode,value:boolean)=>{setRemembersShelfSort(breezeStorage,mode,value);setShelfRemember(current=>({...current,[mode]:value}));}} onClose={()=>setShelfSettingsOpen(false)}/>}
    {maskedDialog&&<MaskedKeywordsDialog words={maskedKeywords} onAdd={value=>setMaskedKeywords(maskedKeywordStore.add(value))} onRemove={value=>setMaskedKeywords(maskedKeywordStore.remove(value))} onClose={()=>setMaskedDialog(false)}/>}
    {screen==='detail'&&favoriteFolders&&<FavoriteFolderPicker dark={darkTheme} store={favoriteFolders.store} initial={favoriteFolders.initial} onResult={applyFavoriteFolders}/>}
    {favoritePrompt&&<FavoritePromptDialog key={favoritePrompt.id} input={favoritePrompt.input} onResult={value=>{const current=favoritePrompt;setFavoritePrompt(null);current.resolve(value);}}/>}
    <MultiSourceSelector dark={darkTheme} visible={aggregateSelectorOpen} options={sourceOptions} draft={aggregateDraft} onChange={setAggregateDraft} onClose={()=>setAggregateSelectorOpen(false)} onApply={()=>{aggregateSelection.current={...aggregateDraft};setAggregateSelectorOpen(false);}}/>
    {bookmarkFilterOpen&&<SearchBookmarkFilterDialog sources={[...new Set(bookmarks.map(item=>item.source))].map(id=>({id,name:id===BIKA_PLUGIN_ID?'哔咔':id===JM_PLUGIN_ID?'禁漫':pluginRegistry.get(id)?.name||id}))} initial={{sources:bookmarkSources,ascending:bookmarkAscending,probePages:bookmarkProbePages}} onCancel={()=>setBookmarkFilterOpen(false)} onApply={value=>{try{saveBookmarkProbePages(breezeStorage,value.probePages);setBookmarkProbePages(value.probePages);setBookmarkSources(value.sources);setBookmarkAscending(value.ascending);setBookmarkFilterOpen(false);}catch(error){setError(message(error));}}}/>}
    <SourceSelector visible={sourceSelectorOpen} options={screen==='home'?sourceOptions.filter(item=>homeSourceIds.includes(item.id)):sourceOptions} loading={screen==='home'&&homeSourcesLoading} selected={source} onClose={()=>setSourceSelectorOpen(false)} onSelect={id=>{setSourceSelectorOpen(false);const wasHome=screen==='home';if(id===source){if(wasHome){setHomeSourceId(id);saveHomeSource(breezeStorage,id);}return;}if(wasHome)pendingHomeSource.current=id;if(!selectSource(id,true)){pendingHomeSource.current=null;return;}if(wasHome){setHomeSourceId(id);saveHomeSource(breezeStorage,id);}}}/>
    {screen==='search'&&advancedSearch&&<AdvancedSearchDialog dark={darkTheme} scheme={advancedSearch} extern={searchExtern.current} onCancel={()=>setAdvancedSearch(null)} onApply={value=>{searchExtern.current=value;setAdvancedSearch(null);if(results)search();}}/>}
    {!!((error&&!(screen==='search'&&(failedSearch||searchMoreFailed)))||(screen==='search'&&sourceError)) && <Text accessibilityRole="alert" style={styles.error}>{(screen==='search'&&(failedSearch||searchMoreFailed)?'':error)||(screen==='search'?sourceError:'')}</Text>}{loadingPolicy.showLoading && <View pointerEvents="none" style={styles.loading}><ActivityIndicator/><Text style={styles.hint}>加载中…</Text></View>}
  </SafeAreaView></ReaderFontContext.Provider>;
}

function CommentAvatar({item,size,source,runtime,onPreview}:{item:import('./comments/commentFeed').Comment;size:number;source:string;runtime:import('./comments/CommentsView').CommentRuntime;onPreview:(uri:string)=>void}){
 const full=runtime;
 const images=useMemo(()=>createHtyfReadImageService({pluginId:source,plugin:full.imagePlugin,pluginBundle:full.bundle,roots:{download:`${jssdk.getDocumentDir()}/breeze/comment-avatars`,cache:`${jssdk.getCachesDir()}/breeze/comment-avatars`}}),[source,full]);
 const [uri,setUri]=useState('');const [failed,setFailed]=useState(false),[ready,setReady]=useState(false);
 useEffect(()=>{let active=true;const controller=new AbortController();setUri('');setFailed(false);setReady(false);if(!item.avatarPath.trim()||item.avatarUrl.includes('nopic-Male.gif'))return()=>{active=false;controller.abort();};void images.get({url:item.avatarUrl,path:item.avatarPath,comicId:item.id,chapterId:'',isCover:true,signal:controller.signal}).then(path=>{if(active&&path!=='404'&&path!=='nopic-Male.gif')setUri(path.startsWith('file://')?path:`file://${path}`);},()=>{if(active)setFailed(true);});return()=>{active=false;controller.abort();};},[images,item.id,item.avatarUrl,item.avatarPath]);
 return <Pressable accessibilityRole="button" accessibilityLabel={`查看${item.author}的头像`} accessibilityState={{disabled:!ready||failed}} disabled={!ready||failed} onPress={()=>onPreview(uri)} style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',backgroundColor:'#e8e2ef',alignItems:'center',justifyContent:'center'}}>{uri&&!failed?<Image source={{uri}} style={{width:size,height:size}} onLoad={()=>setReady(true)} onError={()=>{setReady(false);setFailed(true);}}/>:<Text style={{color:'#6750a4'}}>●</Text>}</Pressable>;
}

function DetailRouteScreen({navigation}:StackScreenProps<RootStackParams,'Detail'>){
 const focused=useIsFocused();
 const stackDepth=useNavigationState(state=>state.routes.filter(route=>route.name==='Detail').length);
 return <DetailRouteView navigation={navigation} bridge={detailRouteBridge} controller={detailNavigation} focused={focused} stackDepth={stackDepth} holdForReader={()=>readerNavigation.isOpening()&&readerNavigation.queueBackIfTransitioning()}/>;
}

function ReaderRouteScreen({navigation}:StackScreenProps<RootStackParams,'Reader'>){return <ReaderRouteView navigation={navigation} bridge={readerRouteBridge} controller={readerNavigation}/>;}

function DetailListScreen({navigation,route}:StackScreenProps<RootStackParams,'DetailList'>){return <DetailListRouteView navigation={navigation} bridge={detailListRouteBridge} controller={detailListNavigation} id={route.params.id}/>;}
function SearchFlowScreen({navigation,route}:StackScreenProps<RootStackParams,'SearchFlow'>){const focused=useIsFocused();const removalControl=useCallback((actionType?:string)=>searchFlowNavigation.removal(route.params.id,actionType),[route.params.id]);return <ManagedRouteView navigation={navigation} bridge={searchFlowBridge} focused={focused} removalControl={removalControl}/>;}
function AggregateScreen({navigation}:StackScreenProps<RootStackParams,'Aggregate'>){return <ManagedRouteView navigation={navigation} bridge={aggregateBridge}/>;}
function AggregateResultScreen({navigation}:StackScreenProps<RootStackParams,'AggregateResult'>){return <ManagedRouteView navigation={navigation} bridge={aggregateResultBridge}/>;}
function BookmarksScreen({navigation}:StackScreenProps<RootStackParams,'Bookmarks'>){return <ManagedRouteView navigation={navigation} bridge={bookmarksBridge}/>}
function FollowsScreen({navigation}:StackScreenProps<RootStackParams,'Follows'>){return <ManagedRouteView navigation={navigation} bridge={followsBridge}/>;}
function DiscoverFunctionRoute({navigation,route}:StackScreenProps<RootStackParams,'DiscoverFunction'>){return <DiscoverFunctionRouteView navigation={navigation} bridge={discoverFunctionBridge} id={route.params.id}/>;}
function DiscoverListRoute({navigation}:StackScreenProps<RootStackParams,'DiscoverList'>){return <ManagedRouteView navigation={navigation} bridge={discoverListBridge}/>;}
function PluginDetailRoute({navigation,route}:StackScreenProps<RootStackParams,'PluginDetail'>){
 const {id,owner}=route.params,scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme);
 const item=useMemo(()=>pluginRegistry.get(id),[id]),name=item?.name??id;
 return <SafeAreaView style={[styles.root,{backgroundColor:useCalm(dark).bg}]} edges={['top','bottom']}>
  <PluginDetailPage id={id} owner={owner} name={name} version={item?.version??''} dark={dark} english={infoLocale()==='en_US'} header={action=><Header back={()=>navigation.goBack()} title={name} dark={dark} action={action}/>}/>
 </SafeAreaView>;
}
function StandalonePluginSettingsRoute({navigation,route}:StackScreenProps<RootStackParams,'StandalonePluginSettings'>){
 const {id}=route.params,focused=useIsFocused(),scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme),webOpen=useRef(false);
 const open=useCallback((pluginId:string,signal:AbortSignal)=>{const item=pluginRegistry.get(pluginId);return item?openHtyfComicPlugin(pluginId,item.bundle,signal):Promise.reject(new Error('图源未安装'));},[]);
 const openWeb=useCallback((config:WebLoginConfig,plugin:ComicPluginRuntime,onComplete:(value:string)=>void)=>{if(webOpen.current)return;webOpen.current=true;const sessionId=createWebLoginSession({config,plugin,onDispose:()=>{webOpen.current=false;},onComplete:value=>{navigation.goBack();onComplete(value);}});navigation.push('PluginWebLogin',{sessionId,title:config.title||'网页登录'});},[navigation]);
 const loginId=useRef<number|null>(null);
 useEffect(()=>()=>{if(loginId.current!==null)settingsLogins.close(loginId.current);},[]);
 useEffect(()=>{if(focused&&loginId.current!==null){settingsLogins.close(loginId.current);loginId.current=null;}},[focused]);
 const launchLogin=(plugin:ComicPluginRuntime,complete:()=>void)=>{
   if(loginId.current!==null)return;
   loginId.current=settingsLogins.open(plugin,complete);
   navigation.push('PluginLogin',{sessionId:loginId.current});
 };
 const [installed,setInstalled]=useState(()=>pluginRegistry.get(id));
 const name=installed?.name??id;return <StandalonePluginSettings renderManagement={(busy,changed)=>installed?<InstalledManagement onRemoved={()=>{if(navigation.isFocused())navigation.goBack();}} key={id} item={installed} dark={dark} english={infoLocale()==='en_US'} busy={busy} onChanged={(notice,reload)=>{if(reload)setInstalled(pluginRegistry.get(id));changed(notice,reload);}}/>:null} onDetail={owner=>navigation.push('PluginDetail',{id,owner})} onLogin={launchLogin} locale={infoLocale()} id={id} name={name} header={<Header title={name+(infoLocale()==='en_US'?' settings':' 设置')} back={navigation.goBack} dark={dark}/>} open={open} focused={focused} dark={dark} onBack={navigation.goBack} onWebLogin={openWeb}/>;
}
function AboutRoute({navigation}:StackScreenProps<RootStackParams,'About'>){
 const dark=isDarkTheme(readAppThemeMode(breezeStorage),useColorScheme());
 return <AboutPage dark={dark} locale={infoLocale()} onBack={navigation.goBack}/>;
}
function ChangelogRoute({navigation}:StackScreenProps<RootStackParams,'Changelog'>){
 const dark=isDarkTheme(readAppThemeMode(breezeStorage),useColorScheme());
 return <ChangelogPage dark={dark} locale={infoLocale()} onBack={navigation.goBack}/>;
}
function GlobalSettingsRoute({navigation}:StackScreenProps<RootStackParams,'GlobalSettings'>){const focused=useIsFocused(),scheme=useColorScheme(),[mode,setMode]=useState(()=>readAppThemeMode(breezeStorage));useEffect(()=>{if(focused)setMode(readAppThemeMode(breezeStorage));},[focused]);return <GlobalSettingsScreen header={title=><Header settingsLocale={infoLocale()} title={title} back={navigation.goBack} dark={isDarkTheme(mode,scheme)}/>} onStorage={()=>navigation.push('StorageSettings')} locale={infoLocale()} onEink={()=>navigation.push('EinkSettings')} focused={focused} mode={mode} dark={isDarkTheme(mode,scheme)} onBack={navigation.goBack} onAppearance={()=>navigation.push('AppearanceSettings')} onReader={()=>globalReaderSettingsBridge.open()} onContentNetwork={()=>navigation.push('ContentNetworkSettings')} onBehavior={()=>navigation.push('AppBehaviorSettings')} onBookshelf={()=>navigation.push('BookshelfSettings')}/>;}
function AppBehaviorSettingsRoute({navigation}:StackScreenProps<RootStackParams,'AppBehaviorSettings'>){const focused=useIsFocused(),scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme);return <AppBehaviorSettingsScreen locale={infoLocale()} focused={focused} dark={dark} onBack={navigation.goBack}/>;}
function StorageSettingsRoute({navigation,route}:StackScreenProps<RootStackParams,'StorageSettings'|'CacheSettings'|'BackupSettings'>){
 useSettingsRestoreRevision();
 const focused=useIsFocused(),scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme);
 return <StorageSettingsScreen directory={Platform.OS==='android'?comicDirectory:undefined} backup={route.name==='BackupSettings'} openBackup={()=>navigation.push('BackupSettings')} cache={imageCache} english={infoLocale()==='en_US'} dark={dark} focused={focused}
  header={title=><Header settingsLocale={infoLocale()} title={title} back={()=>navigation.goBack()} dark={dark}/>}
  openCache={route.name==='StorageSettings'?()=>navigation.push('CacheSettings'):undefined}/>;
}
function ContentNetworkSettingsRoute({navigation}:StackScreenProps<RootStackParams,'ContentNetworkSettings'>){const focused=useIsFocused(),scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme);return <ContentNetworkSettingsScreen focused={focused} dark={dark} onBack={navigation.goBack}/>;}
function EinkSettingsRoute({navigation}:StackScreenProps<RootStackParams,'EinkSettings'>){
 const focused=useIsFocused(),dark=isDarkTheme(readAppThemeMode(breezeStorage),useColorScheme());
 const [detected,setDetected]=useState(false);
 useEffect(()=>{
  let active=true;
  if(Platform.OS==='android')Promise.all([getManufacturer(),getDevice()]).then(([maker,device])=>{
   if(active)setDetected(isEinkDevice(Platform.OS,[getBrand(),maker,getModel(),device]));
  }).catch(()=>{if(active)setDetected(false)});
  return()=>{active=false};
 },[]);
 return <EinkSettingsScreen dark={dark} locale={infoLocale()} focused={focused} detected={detected} onBack={navigation.goBack}/>;
}
function DetailSettingsRoute({navigation}:StackScreenProps<RootStackParams,'DetailSettings'>){
 const focused=useIsFocused(),dark=isDarkTheme(readAppThemeMode(breezeStorage),useColorScheme());
 return <DetailSettingsScreen dark={dark} locale={infoLocale()} focused={focused} onBack={navigation.goBack}/>;
}
function FontSettingsRoute({navigation}:StackScreenProps<RootStackParams,'FontSettings'>){const dark=isDarkTheme(readAppThemeMode(breezeStorage),useColorScheme()),locale=infoLocale();return <FontSettingsScreen notify={(title,failed)=>{void jssdk.showToast({title,type:failed?'error':'success'}).catch(()=>{});}} fonts={userFonts} dark={dark} focused={useIsFocused()} english={locale==='en_US'} onBack={navigation.goBack} header={(title,tools)=><Header dark={dark} settingsLocale={locale} title={title} back={navigation.goBack} tools={tools}/>}/>;}
function ThemeColorRoute({navigation}:StackScreenProps<RootStackParams,'ThemeColor'>){const dark=isDarkTheme(readAppThemeMode(breezeStorage),useColorScheme());return <ThemeColorScreen dark={dark} focused={useIsFocused()} english={infoLocale()==='en_US'} onBack={navigation.goBack}/>;}
function AppearanceSettingsRoute({navigation}:StackScreenProps<RootStackParams,'AppearanceSettings'>){const focused=useIsFocused(),scheme=useColorScheme();return <AppearanceSettingsScreen onFont={()=>navigation.push('FontSettings')} onColor={()=>navigation.push('ThemeColor')} onDetail={()=>navigation.push('DetailSettings')} systemLanguage={systemLanguage()} focused={focused} systemScheme={scheme} onBack={navigation.goBack}/>;}
function BookshelfSettingsRoute({navigation}:StackScreenProps<RootStackParams,'BookshelfSettings'>){const focused=useIsFocused(),scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme);return <BookshelfSettingsScreen focused={focused} dark={dark} onBack={navigation.goBack}/>;}
function ComicEditRoute({navigation,route}:StackScreenProps<RootStackParams,'ComicEdit'>){
 const {source,comicId}=route.params,dark=isDarkTheme(readAppThemeMode(breezeStorage),useColorScheme()),locale=infoLocale();
 const editColors=useCalm(dark);
 const locked=()=>editLocked(route.params,htyfDownloadQueue.list());
 return <ComicEditScreen pageEdit={(current,change)=>savePageEdit(current,change,locale==='en_US')} dark={dark} english={locale==='en_US'} back={navigation.goBack}
 header={(title,reload)=><Header title={title} settingsLocale={locale} dark={dark} back={navigation.goBack} tools={<Pressable accessibilityRole="button" accessibilityLabel={locale==='en_US'?'Reload':'重新加载'} onPress={reload} style={{padding:8}}><Text style={{fontSize:24,color:editColors.text}}>↻</Text></Pressable>}/>}
 load={()=>offlineLibrary.get(source,comicId)} locked={locked}
 save={(current,change)=>serialOffline(source,comicId,async()=>{
 if(locked())throw Error('Pending downloads');
 return offlineLibrary.edit(current,change);
 })}
 cover={current=><ComicCover cover={object(current.comicMetadata?.cover)} comicId={comicId} source={source} images={null} width={148} height={210} borderRadius={14} onPreview={uri=>navigation.push('ImagePreview',{uri})}/>}
 changeCover={changeComicCover} resolve={resolveEditPage} preview={uri=>navigation.push('ImagePreview',{uri})}/>;
}
function DownloadTasksRoute({navigation}:StackScreenProps<RootStackParams,'DownloadTasks'>){const focused=useIsFocused(),scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme);return <DownloadTaskScreen locale={infoLocale()} queue={htyfDownloadQueue} focused={focused} dark={dark} onBack={navigation.goBack}/>;}
function SyncSettingsRoute({navigation}:StackScreenProps<RootStackParams,'SyncSettings'>){const focused=useIsFocused(),scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme);return <SyncSettingsScreen focused={focused} dark={dark} onBack={navigation.goBack} onOpenConfig={()=>navigation.push('SyncConfig')}/>;}
function SyncConfigRoute({navigation}:StackScreenProps<RootStackParams,'SyncConfig'>){const focused=useIsFocused(),scheme=useColorScheme(),dark=isDarkTheme(readAppThemeMode(breezeStorage),scheme);return <SyncConfigScreen locale={infoLocale()} focused={focused} dark={dark} onBack={navigation.goBack}/>;}
function PluginSettingsScreen({navigation}:StackScreenProps<RootStackParams,'PluginSettings'>){return <ManagedRouteView navigation={navigation} bridge={pluginSettingsBridge}/>;}
function PluginLoginScreen({navigation}:StackScreenProps<RootStackParams,'PluginLogin'>){return <ManagedRouteView navigation={navigation} bridge={pluginLoginBridge}/>;}
function PluginManagerScreen({navigation}:StackScreenProps<RootStackParams,'PluginManager'>){return <ManagedRouteView navigation={navigation} bridge={pluginManagerBridge}/>;}
function PluginCloudScreen({navigation}:StackScreenProps<RootStackParams,'PluginCloud'>){return <ManagedRouteView navigation={navigation} bridge={pluginCloudBridge}/>;}

function PluginWebLoginScreen({route,navigation}:StackScreenProps<RootStackParams,'PluginWebLogin'>){
 const {sessionId,title}=route.params;
 return <SafeAreaView style={styles.root} edges={['top','bottom']}><Header title={title} back={navigation.goBack}/><PluginWebLoginRouteView sessionId={sessionId}/></SafeAreaView>;
}

function ImagePreviewScreen({route,navigation}:StackScreenProps<RootStackParams,'ImagePreview'>){return <ReaderImageViewer uri={route.params.uri} onClose={navigation.goBack}/>;}

function CommentsScreen({route,navigation}:StackScreenProps<RootStackParams,'Comments'>){const {source,comicId,title}=route.params,focused=useIsFocused(),opening=useRef(false);useEffect(()=>{if(focused)opening.current=false;},[focused]);const open=useCallback((signal:AbortSignal)=>{const installed=pluginRegistry.get(source);return installed?.enabled?openHtyfComicPlugin(source,installed.bundle,signal):Promise.reject(new Error('图源未安装或已停用'));},[source]);const preview=(uri:string)=>{if(!opening.current){opening.current=true;navigation.push('ImagePreview',{uri});}};return <SafeAreaView style={styles.root} edges={['top','bottom']}><Header title={`${title} · 评论`} back={navigation.goBack}/><CommentsView comicId={comicId} open={open} renderAvatar={(item,size,runtime)=><CommentAvatar item={item} size={size} source={source} runtime={runtime} onPreview={preview}/>}/></SafeAreaView>;}

function DiscoverWebScreen({route,navigation}:StackScreenProps<RootStackParams,'DiscoverWeb'>){return <SafeAreaView style={styles.root} edges={['top','bottom']}><Header title={route.params.title||'网页'} back={navigation.goBack}/><DiscoverWebView url={route.params.url}/></SafeAreaView>;}

/** 在路由入栈时读取最新偏好，避免必须重启后墨水屏切换动画才生效。 */
function pageTransitionOptions(){
 const ink=readEinkSettings(breezeStorage);
 const slide=Platform.OS==='ios'&&!(ink.enabled&&ink.noRouteTransition);
 return {animation:slide?'default' as const:'none' as const,gestureEnabled:Platform.OS==='ios'};
}
export default function Root(){
 const themeRevision=useSettingsRestoreRevision();
 React.useLayoutEffect(()=>refreshTheme(breezeStorage),[themeRevision]);
 const [pending,setPending]=useState(hasDownloadRecovery),[failed,setFailed]=useState(false);
 useEffect(()=>{if(!pending||failed)return;let live=true;
   void recoverDownloadBackup().then(()=>{if(live)setPending(false);},()=>{if(live)setFailed(true);});
   return ()=>{live=false;};
 },[pending,failed]);
 if(pending)return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}>{failed?<Pressable accessibilityRole="button" onPress={()=>setFailed(false)} style={{padding:18}}><Text>{infoLocale()==='en_US'?'Could not recover downloads. Tap to retry.':'恢复下载文件失败，点按重试'}</Text></Pressable>:<ActivityIndicator/>}</View>;
 return <FontProvider fonts={userFonts}><ReadyRoot/></FontProvider>;
}
function ReadyRoot(){const insets=useSafeAreaInsets(),ready=useCacheStartup(),scheme=useColorScheme();if(!ready){const c=calm(isDarkTheme(readAppThemeMode(breezeStorage),scheme));return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:c.bg}}><ActivityIndicator color={c.accent}/></View>;}return <GestureHandlerRootView style={{flex:1}}><InTreeOverlayProvider insets={insets}><NavigationIndependentTree><NavigationContainer><RootStack.Navigator screenListeners={{transitionEnd:()=>notifyLayoutTransition()}} screenOptions={{headerShown:false,animation:'none',detachPreviousScreen:false}}><RootStack.Screen name="Main" component={RestorableMain}/><RootStack.Screen name="About" component={AboutRoute}/><RootStack.Screen name="Changelog" component={ChangelogRoute}/><RootStack.Screen name="GlobalSettings" component={GlobalSettingsRoute}/><RootStack.Screen name="BackupSettings" component={StorageSettingsRoute}/><RootStack.Screen name="StorageSettings" component={StorageSettingsRoute}/><RootStack.Screen name="CacheSettings" component={StorageSettingsRoute}/><RootStack.Screen name="EinkSettings" component={EinkSettingsRoute}/><RootStack.Screen name="DetailSettings" component={DetailSettingsRoute}/><RootStack.Screen name="FontSettings" component={FontSettingsRoute}/><RootStack.Screen name="ThemeColor" component={ThemeColorRoute}/><RootStack.Screen name="AppearanceSettings" component={AppearanceSettingsRoute}/><RootStack.Screen name="ContentNetworkSettings" component={ContentNetworkSettingsRoute}/><RootStack.Screen name="AppBehaviorSettings" component={AppBehaviorSettingsRoute}/><RootStack.Screen name="DiscoverFunction" component={DiscoverFunctionRoute}/><RootStack.Screen name="DiscoverList" component={DiscoverListRoute}/><RootStack.Screen name="PluginDetail" component={PluginDetailRoute}/><RootStack.Screen name="StandalonePluginSettings" component={StandalonePluginSettingsRoute}/><RootStack.Screen name="BookshelfSettings" component={BookshelfSettingsRoute}/><RootStack.Screen name="SyncSettings" component={SyncSettingsRoute}/><RootStack.Screen name="SyncConfig" component={SyncConfigRoute}/><RootStack.Screen name="DownloadTasks" component={DownloadTasksRoute}/><RootStack.Screen name="ComicEdit" component={ComicEditRoute} options={pageTransitionOptions}/><RootStack.Screen name="Detail" component={DetailRouteScreen} options={pageTransitionOptions}/><RootStack.Screen name="Reader" component={ReaderRouteScreen}/><RootStack.Screen name="DiscoverWeb" component={DiscoverWebScreen}/><RootStack.Screen name="PluginWebLogin" component={PluginWebLoginScreen}/><RootStack.Screen name="PluginManager" component={PluginManagerScreen}/><RootStack.Screen name="PluginCloud" component={PluginCloudScreen}/><RootStack.Screen name="PluginSettings" component={PluginSettingsScreen}/><RootStack.Screen name="PluginLogin" component={PluginLoginScreen}/><RootStack.Screen name="Follows" component={FollowsScreen}/><RootStack.Screen name="Bookmarks" component={BookmarksScreen}/><RootStack.Screen name="Aggregate" component={AggregateScreen}/><RootStack.Screen name="AggregateResult" component={AggregateResultScreen}/><RootStack.Screen name="SearchFlow" component={SearchFlowScreen} options={pageTransitionOptions}/><RootStack.Screen name="DetailList" component={DetailListScreen} options={pageTransitionOptions}/><RootStack.Screen name="Comments" component={CommentsScreen}/><RootStack.Screen name="ImagePreview" component={ImagePreviewScreen}/></RootStack.Navigator></NavigationContainer></NavigationIndependentTree></InTreeOverlayProvider></GestureHandlerRootView>;}

const styles=StyleSheet.create({
  detailChip:{paddingHorizontal:10,paddingVertical:5,borderRadius:9,backgroundColor:'#e8edf3'},
  autoOptions:{paddingHorizontal:12,paddingVertical:4,borderRadius:12,backgroundColor:'#f0edf4'},autoOption:{minHeight:48,flexDirection:'row',alignItems:'center'},
  autoPause:{position:'absolute',right:12,bottom:18,backgroundColor:'#476c91',borderRadius:20,padding:10},
  pageControl:{flex:1,flexDirection:'row',alignItems:'center'},pageSlider:{flex:1,height:40},chapterGroup:{minHeight:36,justifyContent:'center',paddingHorizontal:16,paddingTop:8},chapterGroupText:{fontWeight:'700',color:'#305c88'},chapterRow:{minHeight:52,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8,paddingHorizontal:16,paddingVertical:10},chapterRowSelected:{backgroundColor:'#dce9fa'},currentChapter:{color:'#305c88',fontWeight:'700'},
  root:{flex:1,backgroundColor:'#fafafa'},flex:{flex:1},header:{minHeight:52,flexDirection:'row',alignItems:'center',paddingHorizontal:16,backgroundColor:'#fafafa'},back:{minHeight:44,justifyContent:'center',paddingRight:12},action:{fontSize:16,color:'#305c88'},headerTitle:{fontSize:20,fontWeight:'600',color:'#222',flexShrink:1},row:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,paddingVertical:6},button:{minHeight:44,paddingHorizontal:14,justifyContent:'center',alignItems:'center',backgroundColor:'#476c91',borderRadius:8},disabled:{opacity:.45},buttonText:{color:'#fff',fontSize:14},input:{flexGrow:1,minHeight:44,borderWidth:1,borderColor:'#ccc',borderRadius:8,paddingHorizontal:12,color:'#222',backgroundColor:'#fff'},listItem:{minHeight:52,justifyContent:'center',paddingHorizontal:16,paddingVertical:10,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#ddd'},itemTitle:{fontSize:16,color:'#222'},comicItem:{flexDirection:'row',gap:12,marginHorizontal:12,marginVertical:6,padding:8,backgroundColor:'#fff',borderRadius:10},comicText:{flex:1,justifyContent:'center',gap:8},cover:{overflow:'hidden',borderRadius:8,backgroundColor:'#e6e6e6',alignItems:'center',justifyContent:'center'},coverHint:{color:'#777',fontSize:12},detailCover:{alignItems:'center'},content:{padding:16,gap:12},title:{fontSize:22,fontWeight:'700',color:'#222'},description:{color:'#555',lineHeight:22},section:{fontSize:18,fontWeight:'600',color:'#222',marginTop:12},hint:{color:'#777',padding:12},error:{color:'#b3261e',padding:12},loading:{position:'absolute',bottom:12,alignSelf:'center',flexDirection:'row',alignItems:'center',backgroundColor:'#fff',borderRadius:10,padding:6},reader:{flex:1,backgroundColor:'#111'},readerSettings:{flexGrow:0},readerSettingsContent:{gap:8,paddingHorizontal:12,paddingVertical:6},readerText:{color:'#fff',fontSize:15},imagePlaceholder:{height:180,alignItems:'center',justifyContent:'center'},label:{color:'#222',fontSize:15,marginBottom:6},captcha:{height:80,width:200},
});
