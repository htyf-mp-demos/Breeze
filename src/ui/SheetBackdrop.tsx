import React from 'react';
import {BottomSheetBackdrop,type BottomSheetBackdropProps} from '@gorhom/bottom-sheet';
/** 背景透明度跟随 Bottom Sheet 的打开和关闭动画。 */
export function SheetBackdrop({label,opacity=0.45,dismissible=true,...props}:BottomSheetBackdropProps&{label:string;opacity?:number;dismissible?:boolean}){
 return <BottomSheetBackdrop {...props} opacity={opacity} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior={dismissible?'close':'none'} accessible accessibilityRole="button" accessibilityLabel={label}/>;
}
