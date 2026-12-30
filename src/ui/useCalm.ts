import { useSyncExternalStore } from 'react';
import { calm } from './breezeInfo';
import { defaultSeed, seedKey, blackKey, isSeed } from './themeColor';
import type { HistoryStorage } from '../reader/readHistory';

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function theme(seed: number, black: boolean) {
  return {
    seed,
    black,
    light: calm(false, seed, black),
    dark: calm(true, seed, black),
  };
}
let current = theme(defaultSeed, true);
const snapshot = () => current;
export function refreshTheme(storage: HistoryStorage) {
  const value = Number(storage.getString(seedKey)),
    seed = isSeed(value) ? value : defaultSeed,
    black = storage.getString(blackKey) !== 'false';
  if (seed === current.seed && black === current.black) return;
  current = theme(seed, black);
  listeners.forEach(fn => fn());
}
export function selectColor(storage: HistoryStorage, seed: number) {
  if (!isSeed(seed)) throw Error('Invalid seed color');
  storage.set(seedKey, String(seed));
  refreshTheme(storage);
}
export function setAmoled(storage: HistoryStorage, black: boolean) {
  storage.set(blackKey, String(black));
  refreshTheme(storage);
}
export function useThemeColors() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
export function useCalm(dark: boolean) {
  const colors = useThemeColors();
  return dark ? colors.dark : colors.light;
}
