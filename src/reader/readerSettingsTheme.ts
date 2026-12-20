import {createContext,useContext} from 'react';
export const readerSettingsPalettes={light:{surface:'#faf8fc',card:'#f0edf4',text:'#25212a',secondary:'#625b68',border:'#cac4d0',accent:'#6750a4',accentText:'#4f378b',selected:'#e9ddf7',handle:'#c5beca'},dark:{surface:'#141218',card:'#2b2930',text:'#e6e0e9',secondary:'#cac4d0',border:'#49454f',accent:'#d0bcff',accentText:'#eaddff',selected:'#4f378b',handle:'#938f99'}} as const;
export const ReaderSettingsTheme=createContext(readerSettingsPalettes.light as typeof readerSettingsPalettes.light|typeof readerSettingsPalettes.dark);
export const useReaderSettingsPalette=()=>useContext(ReaderSettingsTheme);
