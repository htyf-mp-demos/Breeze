import BottomSheet,{BottomSheetView} from '@gorhom/bottom-sheet';
import {Portal,PortalHost,PortalProvider} from '@gorhom/portal';
import React,{createContext,useCallback,useContext,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import { Text } from './AppText';
import { BackHandler, Pressable, View } from 'react-native';
import {useSheetDismiss} from './useSheetDismiss';
import {SheetBackdrop} from './SheetBackdrop';

type Entry={id:number;content:React.ReactNode;close:()=>void;fullScreen?:boolean};
type OverlayHost={put:(entry:Entry)=>void;remove:(id:number)=>void;isOpen:()=>boolean};
const Context=createContext<OverlayHost|null>(null);
let nextId=0;
export function useOverlayIsOpen(){return useContext(Context)?.isOpen??(()=>false);}
type ConfirmOptions={title:string;description:string;confirmText:string;cancelText:string;onConfirm:()=>void;onCancel?:()=>void;dismissOnBackdrop?:boolean;fullScreen?:boolean;bottomInset?:number};
/** 关闭旧弹窗后调用回调，允许确认后立即打开下一层确认。 */
export function useConfirmDialog(){
 const host=useContext(Context);
 return useCallback((options:ConfirmOptions)=>{
  if(!host)throw new Error('弹窗容器未初始化');
  const id=++nextId;let finished=false;
  const finish=(confirmed:boolean)=>{if(finished)return;finished=true;host.remove(id);if(confirmed)options.onConfirm();else options.onCancel?.();};
  let requestClose=()=>finish(false);
  host.put({id,fullScreen:options.fullScreen,close:()=>requestClose(),content:<ConfirmSheet key={id} options={options} finish={finish} registerClose={close=>{requestClose=close;}}/>});
 },[host]);
}

function ConfirmSheet({options,finish,registerClose}:{options:ConfirmOptions;finish:(confirmed:boolean)=>void;registerClose:(close:()=>void)=>void}){
 const {sheet,close,onClosed}=useSheetDismiss(()=>finish(false));
 registerClose(()=>close());
 return <View style={{flex:1}}><BottomSheet ref={sheet} backdropComponent={props=><SheetBackdrop {...props} opacity={0.38} label="关闭确认弹窗" dismissible={options.dismissOnBackdrop!==false}/>} accessible={false} index={0} enableDynamicSizing enablePanDownToClose={options.dismissOnBackdrop!==false} onClose={onClosed} backgroundStyle={{backgroundColor:'#fdfbff',borderRadius:24}} handleIndicatorStyle={{backgroundColor:'#c5beca',width:40}}><BottomSheetView style={{paddingHorizontal:24,paddingTop:8,paddingBottom:Math.max(24,(options.bottomInset??0)+12)}}><Text style={{fontSize:22,color:'#222',marginBottom:16}}>{options.title}</Text><Text style={{fontSize:16,color:'#49454f'}}>{options.description}</Text><View style={{flexDirection:'row',justifyContent:'flex-end',gap:12,marginTop:20}}><Pressable accessibilityRole="button" accessibilityLabel={options.cancelText} onPress={()=>close()} style={{padding:10}}><Text style={{color:'#6750a4'}}>{options.cancelText}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={options.confirmText} onPress={()=>close(()=>finish(true))} style={{padding:10}}><Text style={{color:'#6750a4'}}>{options.confirmText}</Text></Pressable></View></BottomSheetView></BottomSheet></View>;
}

/** 浮层挂在小程序根视图内，避免宿主外部的原生窗口。 */
export function InTreeOverlayProvider({children,insets}:{children:React.ReactNode;insets:{top:number;bottom:number}}){
 const [entries,setEntries]=useState<Entry[]>([]),latest=useRef(entries);latest.current=entries;
 const host=useMemo<OverlayHost>(()=>({put:entry=>setEntries(old=>{const index=old.findIndex(item=>item.id===entry.id);if(index<0)return [...old,entry];const next=[...old];next[index]=entry;return next;}),remove:id=>setEntries(old=>old.some(item=>item.id===id)?old.filter(item=>item.id!==id):old),isOpen:()=>latest.current.length>0}),[]);
 useEffect(()=>{if(!entries.length)return;const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{const top=latest.current.at(-1);if(!top)return false;top.close();return true;});return()=>subscription.remove();},[entries.length]);
 return <PortalProvider shouldAddRootHost={false}><Context.Provider value={host}><View style={{flex:1}}><View style={{flex:1}} accessibilityElementsHidden={entries.length>0} importantForAccessibility={entries.length?'no-hide-descendants':'auto'}>{children}</View>{entries.map((entry,index)=><Portal hostName="breeze-overlays" name={String(entry.id)} key={entry.id}><View testID="in-tree-overlay" accessibilityViewIsModal={index===entries.length-1} importantForAccessibility={index===entries.length-1?'auto':'no-hide-descendants'} style={{position:'absolute',top:entry.fullScreen?0:insets.top,bottom:entry.fullScreen?0:insets.bottom,left:0,right:0,zIndex:1000+index,elevation:1000+index}}>{entry.content}</View></Portal>)}<PortalHost name="breeze-overlays"/></View></Context.Provider></PortalProvider>;
}

/** 保留调用处的状态和关闭回调，内容由根视图统一叠放。 */
export function InTreeOverlay({visible=true,onRequestClose,children,fullScreen=false}:{visible?:boolean;onRequestClose:()=>void;children:React.ReactNode;fullScreen?:boolean}){
 const host=useContext(Context),id=useRef<number|null>(null),close=useRef(onRequestClose);if(id.current===null)id.current=++nextId;const key=id.current;close.current=onRequestClose;
 useLayoutEffect(()=>{if(!host||!visible)return;host.put({id:key,content:children,close:()=>close.current(),fullScreen});},[host,key,visible,children,fullScreen]);
 useLayoutEffect(()=>()=>host?.remove(key),[host,key]);
 useLayoutEffect(()=>{if(host&&!visible)host.remove(key);},[host,key,visible]);
 if(host||!visible)return null;
 return <View testID="in-tree-overlay" accessibilityViewIsModal style={{position:'absolute',top:0,bottom:0,left:0,right:0,zIndex:1000,elevation:1000}}>{children}</View>;
}
