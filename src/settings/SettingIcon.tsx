import React from 'react';
import Svg, { Path } from 'react-native-svg';
const paths = {
  restart:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  font:'M4 4h16v16H4zM8 16l4-9 4 9M9 14h6',
  edit:'M4 16 17 3l4 4L8 20H4zM14 6l4 4',
  volume:'M4 4h16v16H4zM9 4v16M13 9h4M13 13h4',
  close:'M6 6l12 12M18 6 6 18',
  transfer:'M7 3v17m-4-4 4 4 4-4M17 21V4m-4 4 4-4 4 4',
  upload:'M4 16v4h16v-4M12 15V3m-6 6 6-6 6 6',
  download:'M4 16v4h16v-4M12 3v12m-6-6 6 6 6-6',
  folder:'M3 5h7l2 3h9v12H3z',
  palette:
    'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3c6 0 4-12-6-12ZM7 11h.2M10 7h.2M15 7h.2M18 11h.2',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  ink: 'M5 3h14v18H5zM9 6h7M9 10h7M9 14h4M11 18h2',
  shelf: 'M7 3h14v16H7zM3 7v15h14M13 3v9l3-2 3 2V3',
  behavior:
    'M10 3h4l1 3 3-1 2 3-2 3v2l2 3-2 3-3-1-1 3h-4l-1-3-3 1-2-3 2-3v-2L4 8l2-3 3 1zM15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  tune: 'M3 6h10m4 0h4M3 12h4m4 0h10M3 18h10m4 0h4M15 4v4M9 10v4m6 2v4',
  block: 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M6 6l12 12',
  contrast: 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 3v18M15 7v10M18 10v4',
  storage: 'M3 4h18v6H3zM3 14h18v6H3zM7 7h1m-1 10h1',
  clean: 'M4 20h15l2-8-10-3-7 11zm10-10 2-7 3 1-2 7M8 20l2-4m3 4 1-3',
  limit: 'M4 19V5m0 14h17M8 16v-4m5 4V8m5 8v-6M6 4h14',
  auto: 'M5 6a9 9 0 1 1-1 11M5 2v5h5m2 0v5l4 2',
  refresh: 'M20 5v6h-6M20 11a8 8 0 1 0-2 7',
  remove: 'M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7',
  next: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  check: 'M4 12l5 5L20 6',
};
export type SettingSymbol = keyof typeof paths;
export function SettingIcon({
  name,
  color,
  size = 19,
}: {
  name: SettingSymbol;
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        stroke={color}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
      />
    </Svg>
  );
}
