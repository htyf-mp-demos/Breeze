import React from 'react';
import {useIsFocused} from '@react-navigation/native';

/** 同一个搜索内容可能被多个栈页面引用，只挂载当前焦点页面的副本。 */
export function FocusedRouteContent({children}:{children:React.ReactNode}){
 return useIsFocused()?<>{children}</>:null;
}
