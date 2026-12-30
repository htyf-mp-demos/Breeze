import {useCalm} from '../ui/useCalm';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, useWindowDimensions, View } from 'react-native';
import jssdk from '@htyf-mp/js-sdk';
import Svg, { Path } from 'react-native-svg';
import { subscribeLayoutTransition } from '../navigation/layoutTransition';

/** 仅在标题行与宿主胶囊相交时避让，两个操作始终保留 44 点触摸区。 */
export function DiscoverHeader({
  english = false,
  dark = false,
  active = true,
  onOrder,
  onSearch,
}: {
  english?: boolean;
  dark?: boolean;
  active?: boolean;
  onOrder: () => void;
  onSearch: () => void;
}) {
  const row = useRef<React.ComponentRef<typeof View>>(null),
    activeRef = useRef(active),
    epoch = useRef(0),
    settling = useRef(false),
    lastHit = useRef<{
      x: number;
      y: number;
      width: number;
      height: number;
      left: number;
      right: number;
      top: number;
      bottom: number;
    } | null>(null),
    window = useWindowDimensions(),
    [inset, setInset] = useState(0);
  if (activeRef.current !== active) {
    activeRef.current = active;
    epoch.current++;
    if (active) settling.current = true;
  }
  const measure = useCallback(() => {
    if (!activeRef.current) return;
    const current = epoch.current;
    row.current?.measureInWindow((x, y, width, height) => {
      if (!activeRef.current || current !== epoch.current) return;
      const r = jssdk.getMenuButtonBoundingClientRect(),
        gap = 8;
      const valid =
        r &&
        [r.left, r.right, r.top, r.bottom].every(Number.isFinite) &&
        r.right > r.left &&
        r.bottom > r.top;
      const hit =
          valid &&
          y < r.bottom + gap &&
          y + height > r.top - gap &&
          x < r.right + gap &&
          x + width > r.left - gap,
        last = lastHit.current;
      if (
        valid &&
        settling.current &&
        last &&
        width === last.width &&
        height === last.height &&
        y === last.y &&
        r.left === last.left &&
        r.right === last.right &&
        r.top === last.top &&
        r.bottom === last.bottom &&
        x !== last.x
      )
        return;
      if (hit) {
        lastHit.current = {
          x,
          y,
          width,
          height,
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
        };
        settling.current = false;
      } else if (!valid) lastHit.current = null;
      setInset(hit ? Math.max(0, x + width - r.left + gap) : 0);
    });
  }, []);
  useEffect(() => {
    if (!active) return;
    const timers = [100, 500, 1500, 3000].map(delay =>
      setTimeout(() => {
        if (delay === 3000) settling.current = false;
        measure();
      }, delay),
    );
    return () => timers.forEach(clearTimeout);
  }, [active, measure, window.width, window.height]);
  useEffect(() => subscribeLayoutTransition(measure), [measure]);
  const c = useCalm(dark),
    color = c.text;
  return (
    <View
      ref={row}
      onLayout={measure}
      style={{
        height: 52,
        paddingLeft: 16,
        paddingRight: inset,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: c.bg,
      }}
    >
      <Text
        numberOfLines={1}
        style={{ flex: 1, fontSize: 20, fontWeight: '600', color }}
      >
        {english ? 'Discover' : '发现'}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={english ? 'Search' : '搜索'}
        onPress={onSearch}
        style={{
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            fill={color}
            d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-1.4 1.4l.3.3v.8l5 5 1.5-1.5zm-5 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"
          />
        </Svg>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={english ? 'Custom plugin order' : '自定义插件顺序'}
        onPress={onOrder}
        style={{
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            fill={color}
            d="M3 5h18v2H3zm0 4h18v2H3zm0 4h18v2H3zm0 4h18v2H3z"
          />
        </Svg>
      </Pressable>
    </View>
  );
}
