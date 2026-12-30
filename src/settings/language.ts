import type { HistoryStorage } from '../reader/readHistory';
export type Language = 'zh_CN' | 'en_US';
export type LanguagePreference = Language | 'system';
const key = 'appearance:language:v1';

/** 缺失或损坏的偏好回到跟随系统。 */
export function languagePreference(
  storage: HistoryStorage,
): LanguagePreference {
  const value = storage.getString(key);
  return value === 'zh_CN' || value === 'en_US' ? value : 'system';
}
export function saveLanguage(
  storage: HistoryStorage,
  value: LanguagePreference,
) {
  storage.set(key, value);
}
export function resolveLanguage(
  storage: HistoryStorage,
  system: Language,
): Language {
  const value = languagePreference(storage);
  return value === 'system' ? system : value;
}
