import { getLocales } from 'react-native-localize';
import { breezeStorage } from '../storage/storage';
import { resolveLanguage, type Language } from '../settings/language';

/** 原版提供简体中文和英语，其他系统语言回退到英语。 */
export function systemLanguage(): Language {
  return getLocales()[0]?.languageCode === 'zh' ? 'zh_CN' : 'en_US';
}
export function infoLocale() {
  return resolveLanguage(breezeStorage, systemLanguage());
}
