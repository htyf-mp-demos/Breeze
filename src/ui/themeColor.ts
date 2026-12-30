// Swatches and contrast adjustments from lib/ui/theme/calm_theme.dart.
export const seeds = [
  [
    '晴空',
    'Sky',
    '2B8CEE',
    'F6F9FD',
    'EDF3FA',
    '68B5FF',
    '131823',
    '232B3E',
    '0B1929',
  ],
  [
    '薄荷',
    'Mint',
    '18A883',
    'F5FBF9',
    'EAF5F1',
    '4FD8B2',
    '121B1A',
    '20302E',
    '0A1F19',
  ],
  [
    '珊瑚',
    'Coral',
    'E86655',
    'FDF8F7',
    'F9EFEA',
    'FF9688',
    '1D1517',
    '312327',
    '29100D',
  ],
  [
    '柑橘',
    'Tangerine',
    'E5811C',
    'FDF9F4',
    'F8F1E7',
    'FFB562',
    '1C1712',
    '30271E',
    '261706',
  ],
  [
    '鸢尾',
    'Iris',
    '675FEA',
    'F7F7FE',
    'EFEFFA',
    'A19BFF',
    '151624',
    '25273D',
    '13112B',
  ],
  [
    '樱粉',
    'Sakura',
    'DC5788',
    'FDF7FA',
    'F9EEF3',
    'FF92B9',
    '1D141A',
    '31212B',
    '290D18',
  ],
] as const;
export const seedKey = 'appearance:seedColor',
  blackKey = 'appearance:isAMOLED',
  defaultSeed = 0xff2b8cee;
export const isSeed = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 0xff000000 &&
  value <= 0xffffffff;
export const clamp = (n: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, n));
export const hex = (n: number) =>
  '#' + (n & 0xffffff).toString(16).padStart(6, '0').toUpperCase();
export function hsv(n: number) {
  const [r, g, b] = [16, 8, 0].map(shift => ((n >> shift) & 255) / 255);
  const v = Math.max(r, g, b),
    delta = v - Math.min(r, g, b);
  const h = !delta
    ? 0
    : ((v === r
        ? (g - b) / delta
        : v === g
          ? (b - r) / delta + 2
          : (r - g) / delta + 4) *
        60 +
        360) %
      360;
  return { h, s: v ? delta / v : 0, v };
}
export function argb(h: number, s: number, v: number) {
  const channel = (offset: number) => {
    const k = (offset + h / 60) % 6;
    return Math.round(255 * v * (1 - s * clamp(Math.min(k, 4 - k))));
  };
  return 0xff000000 + channel(5) * 65536 + channel(3) * 256 + channel(1);
}
function hsl(h: number, s: number, l: number) {
  const v = l + s * Math.min(l, 1 - l);
  return argb(h, v ? 2 * (1 - l / v) : 0, v);
}
function blend(a: number, b: number, alpha: number) {
  return hex(
    [16, 8, 0].reduce(
      (n, k) =>
        n * 256 +
        Math.round(((a >> k) & 255) * alpha + ((b >> k) & 255) * (1 - alpha)),
      0,
    ),
  );
}
function luminance(a: number) {
  return [16, 8, 0].reduce((n, k, i) => {
    const x = ((a >> k) & 255) / 255;
    return (
      n +
      [0.2126, 0.7152, 0.0722][i] *
        (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}
export function tokens(seed: number, dark: boolean, black: boolean) {
  const item = seeds.find(row => '#' + row[2] === hex(seed));
  let bg, surface2, accent, accentFg;
  if (item) {
    accent = '#' + item[dark ? 5 : 2];
    bg = '#' + item[dark ? 6 : 3];
    surface2 = '#' + item[dark ? 7 : 4];
    accentFg = dark ? '#' + item[8] : '#FFFFFF';
  } else {
    const { h, s, v } = hsv(seed),
      l = v * (1 - s / 2),
      sat = l > 0 && l < 1 ? (v - l) / Math.min(l, 1 - l) : 0;
    const a = dark
      ? hsl(h, Math.min(0.62, sat), clamp(l, 0.66, 0.74))
      : hsl(h, Math.min(0.72, sat), clamp(l, 0.42, 0.5));
    accent = hex(a);
    accentFg = dark
      ? hex(hsl(hsv(a).h, Math.min(sat * 0.7, 0.55), 0.12))
      : luminance(a) >= 0.52
        ? '#0B1929'
        : '#FFFFFF';
    bg = dark ? blend(a, 0x131720, 0.06) : blend(a, 0xffffff, 0.04);
    surface2 = blend(a, dark ? 0x212736 : 0xffffff, 0.09);
  }
  const amoled = dark && black;
  return {
    accent,
    accentFg,
    bg: amoled ? '#000000' : bg,
    surface2: amoled ? '#191E2A' : surface2,
    surface: dark ? (amoled ? '#10131A' : '#1B202E') : '#FFFFFF',
  };
}
