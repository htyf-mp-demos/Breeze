import React, { useState, useRef } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import Svg, {
  Circle,
  Rect,
  Defs,
  LinearGradient,
  Stop,
  Path,
} from 'react-native-svg';
import { breezeStorage } from '../storage/storage';
import { Shell, SettingGroup } from './SettingsScreens';
import { selectColor, useCalm, useThemeColors } from '../ui/useCalm';
import { argb, clamp, hex, hsv, seeds } from '../ui/themeColor';

const all = [
  ['红色', 'Red', 'F44336'],
  ['粉色', 'Pink', 'E91E63'],
  ['紫色', 'Purple', '9C27B0'],
  ['深紫色', 'Deep purple', '673AB7'],
  ['靛蓝色', 'Indigo', '3F51B5'],
  ['蓝色', 'Blue', '2196F3'],
  ['浅蓝色', 'Light blue', '03A9F4'],
  ['青色', 'Cyan', '00BCD4'],
  ['水鸭色', 'Teal', '009688'],
  ['绿色', 'Green', '4CAF50'],
  ['浅绿色', 'Light green', '8BC34A'],
  ['酸橙色', 'Lime', 'CDDC39'],
  ['黄色', 'Yellow', 'FFEB3B'],
  ['琥珀色', 'Amber', 'FFC107'],
  ['橙色', 'Orange', 'FF9800'],
  ['深橙色', 'Deep orange', 'FF5722'],
  ['棕色', 'Brown', '795548'],
  ['灰色', 'Grey', '9E9E9E'],
  ['蓝灰色', 'Blue grey', '607D8B'],
];
const Ring = React.memo(function HueRing({ radius: r }: { radius: number }) {
  return (
    <>
      {Array.from({ length: 180 }, (_, i) => {
        const point = (h: number) =>
          [
            (r - 9) * Math.cos((h * Math.PI) / 180) + r,
            (r - 9) * Math.sin((h * Math.PI) / 180) + r,
          ].join(' ');
        return (
          <Path
            key={i}
            d={'M' + point(i * 2) + ' L' + point(i * 2 + 2.6)}
            strokeWidth={18}
            stroke={hex(argb(i * 2, 1, 1))}
          />
        );
      })}
    </>
  );
});
function Picker({ seed, english }: { seed: number; english: boolean }) {
  const [width, setWidth] = useState(240),
    r = width / 2,
    inner = (r - 24) / Math.SQRT2;
  const drag = useRef(false),
    last = useRef(hsv(seed)),
    [color, setColor] = useState(last.current);
  const ids = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const { h, s, v } = color,
    angle = (h * Math.PI) / 180;
  function move(x: number, y: number, start = false) {
    const dx = x - r,
      dy = y - r,
      d = Math.hypot(dx, dy);
    if (start) drag.current = d >= r - 21;
    const next = { ...last.current };
    if (drag.current) {
      next.h = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    } else {
      next.s = clamp((1 + dx / inner) / 2);
      next.v = clamp((1 - dy / inner) / 2);
    }
    last.current = next;
    setColor(next);
    selectColor(breezeStorage, argb(next.h, next.s, next.v));
  }
  const u = 2 * s - 1,
    w = 1 - 2 * v,
    dist = inner;
  return (
    <View
      style={{ padding: 16, alignItems: 'center' }}
      onLayout={e => setWidth(clamp(e.nativeEvent.layout.width - 32, 150, 240))}
    >
      <View
        style={{ width, height: width }}
        accessible
        accessibilityLabel={english ? 'Hue ring' : '色环'}
        accessibilityValue={{ text: hex(seed) }}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={e =>
          move(e.nativeEvent.locationX, e.nativeEvent.locationY, true)
        }
        onResponderMove={e =>
          move(e.nativeEvent.locationX, e.nativeEvent.locationY)
        }
      >
        <View pointerEvents="none">
          <Svg width={width} height={width}>
            <Defs>
              <LinearGradient
                id={'sat' + ids}
                x1="0%"
                x2="100%"
                y1="0%"
                y2="0%"
              >
                <Stop offset="0" stopColor="white" />
                <Stop offset="1" stopColor={hex(argb(h, 1, 1))} />
              </LinearGradient>
              <LinearGradient
                id={'val' + ids}
                x1="0%"
                x2="0%"
                y1="0%"
                y2="100%"
              >
                <Stop offset="0" stopColor="black" stopOpacity={0} />
                <Stop offset="1" stopColor="black" />
              </LinearGradient>
            </Defs>
            <Ring radius={r} />
            <Rect
              x={r - inner}
              y={r - inner}
              width={inner * 2}
              height={inner * 2}
              rx={10}
              fill={'url(#sat' + ids + ')'}
            />
            <Rect
              x={r - inner}
              y={r - inner}
              width={inner * 2}
              height={inner * 2}
              rx={10}
              fill={'url(#val' + ids + ')'}
            />
            <Circle
              cx={r + (r - 9) * Math.cos(angle)}
              cy={r + (r - 9) * Math.sin(angle)}
              r={8}
              stroke="white"
              strokeWidth={2}
              fill={hex(argb(h, 1, 1))}
            />
            <Circle
              cx={r + dist * u}
              cy={r + dist * w}
              r={9}
              stroke="white"
              strokeWidth={2}
              fill={hex(seed)}
            />
          </Svg>
        </View>
      </View>
    </View>
  );
}
export function ThemeColorScreen({
  dark,
  focused,
  onBack,
  english,
}: {
  dark: boolean;
  focused: boolean;
  onBack: () => void;
  english: boolean;
}) {
  const c = useCalm(dark),
    { seed } = useThemeColors(),
    [width, setWidth] = useState(288),
    [revision, setRevision] = useState(0);
  const title = english ? 'Theme color' : '主题颜色',
    columns = clamp(Math.floor(width / 76), 4, 9);
  function swatch(row: readonly string[], preset: boolean) {
    const name = row[english ? 1 : 0],
      value = Number('0xff' + row[2]),
      selected = value === seed;
    return (
      <Pressable
        key={name}
        accessibilityRole="radio"
        accessibilityLabel={name}
        accessibilityState={{ checked: selected }}
        onPress={() => {
          selectColor(breezeStorage, value);
          setRevision(n => n + 1);
        }}
        style={
          preset
            ? {
                minHeight: 38,
                borderRadius: 22,
                paddingHorizontal: 13,
                gap: 7,
                flexDirection: 'row',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: selected ? c.accent : c.border,
                backgroundColor: selected ? c.accent + '1C' : c.surface2,
              }
            : {
                width: (width - 8 * (columns - 1)) / columns,
                alignItems: 'center',
                gap: 6,
              }
        }
      >
        <View
          style={{
            backgroundColor: hex(value),
            width: preset ? 16 : 46,
            height: preset ? 16 : 46,
            borderRadius: preset ? 8 : 14,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: selected && !preset ? 3 : 0,
            borderColor: c.accent,
          }}
        >
          {selected && !preset && (
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 19 }}>
              ✓
            </Text>
          )}
        </View>
        <Text
          style={{
            fontSize: 13,
            textAlign: 'center',
            color: selected ? c.accent : c.text,
          }}
        >
          {name}
        </Text>
      </Pressable>
    );
  }
  return (
    <Shell {...{ title, onBack, dark, focused }}>
      <SettingGroup title={title} icon="palette" dark={dark}>
        <View style={{ padding: 16, gap: 12 }}>
          <Text style={{ color: c.hint, fontSize: 13 }}>
            {english
              ? 'Choose primary color for the app'
              : '选择主色，统一应用视觉'}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {seeds.map(row => swatch(row, true))}
          </View>
        </View>
      </SettingGroup>
      <SettingGroup title={english ? 'Custom' : '自定义'} dark={dark}>
        <Picker key={revision} seed={seed} english={english} />
      </SettingGroup>
      <SettingGroup title={english ? 'All' : '全部'} dark={dark}>
        <View
          onLayout={e => setWidth(e.nativeEvent.layout.width)}
          style={{
            margin: 16,
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: 8,
            rowGap: 12,
          }}
        >
          {all.map(row => swatch(row, false))}
        </View>
      </SettingGroup>
    </Shell>
  );
}
