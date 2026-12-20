import React from 'react';
import Svg,{Path} from 'react-native-svg';

const paths={
 back:'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.42-1.41L7.83 13H20z',
 search:'M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.71.71l.27.28v.78L20 21.49 21.49 20zM10 14.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
 tune:'M3 17v2h6v-2zm0-12v2h10V5zm10 16v-2h8v-2h-8v-2h-2v6zm-6-12v2H3v2h4v2h2V9zm14 4v-2H11v2zm-6-4h2V7h4V5h-4V3h-2z',
 close:'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'
};
/** 与 Flutter 搜索栏的 Material 图标保持一致。 */
export function SearchToolbarIcon({name,color='#333'}:{name:keyof typeof paths;color?:string}){
 return <Svg width={24} height={24} viewBox="0 0 24 24"><Path d={paths[name]} fill={color}/></Svg>;
}
