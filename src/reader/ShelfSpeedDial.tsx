import {useCalm} from '../ui/useCalm';
import React, { useEffect, useRef, useState } from 'react';
import { Text } from '../ui/AppText';
import { Animated, Dimensions, Easing, Pressable, ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { InTreeOverlay } from '../ui/InTreeOverlay';

const paths = {
  multi: 'M3 5l2 2 4-4M3 16l2 2 4-4M12 6h9M12 17h9',
  create: 'M2 5h8l2 3h10v12H2zM12 11v6M9 14h6',
  order: 'M4 5h16M4 12h16M4 19h16',
  external: 'M6 3h15v14H6zM2 7v14h15M10 10h7M13.5 6.5v7',
  restore: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2.2Q12 12 12 14M12 17h.1',
  plus: 'M12 4v16M4 12h16',
  close: 'M5 5l14 14m0-14L5 19',
};
export type ShelfAction = {
  icon: keyof typeof paths;
  label: string;
  run: () => void;
};
function icon(name: keyof typeof paths, color: string) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function ShelfSpeedDial({
  actions,
  dark,
  english,
  left,
  instant,
}: {
  actions: ShelfAction[];
  dark: boolean;
  english: boolean;
  left: boolean;
  instant: boolean;
}) {
  const c = useCalm(dark),
    button = useRef<React.ComponentRef<typeof View>>(null);
  const [position, setPosition] = useState<{
    bottom: number;
    edge: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const [progress] = useState(() => new Animated.Value(0));
  const side = left ? 'left' : 'right';
  const t = (zh: string, en: string) => (english ? en : zh);
  function open() {
    const window = Dimensions.get('window');
    const show = (x: number, y: number, w: number, h: number) => {
      const edge = Math.max(8, left ? x : window.width - x - w);
      const width = Math.min(english ? 228 : 194, window.width - 2 * edge);
      setPosition({
        edge,
        bottom: Math.max(0, window.height - y - h),
        width: Math.max(120, width),
        maxHeight: Math.max(96, y - 44),
      });
    };
    if (button.current?.measureInWindow) button.current.measureInWindow(show);
    else show(left ? 16 : window.width - 116, window.height - 108, 100, 44);
  }
  useEffect(() => {
    if (!position) return;
    if (!instant) {
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
    const sub = Dimensions.addEventListener('change', () => setPosition(null));
    return () => {
      progress.stopAnimation();
      sub?.remove();
    };
  }, [position, instant, progress]);
  function close() {
    if (instant) {
      setPosition(null);
      return;
    }
    Animated.timing(progress, {
      toValue: 0,
      duration: 110,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setPosition(null);
    });
  }
  const pill = (opened: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: opened }}
      accessibilityLabel={
        opened
          ? t('关闭书架菜单', 'Close shelf menu')
          : t('打开书架菜单', 'Open shelf menu')
      }
      onPress={opened ? close : open}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        height: 44,
        gap: 6,
        paddingHorizontal: 17,
        borderRadius: 24,
        backgroundColor: c.accent,
      }}
    >
      {icon(opened ? 'close' : 'plus', c.accentFg)}
      <Text style={{ color: c.accentFg, fontWeight: '600', fontSize: 15 }}>
        {opened ? t('收起', 'Close') : t('更多', 'More')}
      </Text>
    </Pressable>
  );
  const rows = actions.map(action => (
    <Pressable
      key={action.icon}
      accessibilityRole="button"
      accessibilityLabel={action.label}
      onPress={() => {
        setPosition(null);
        action.run();
      }}
      style={({ pressed }) => ({
        minHeight: 46,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 10,
        borderRadius: 10,
        backgroundColor: pressed ? c.accent + '20' : 'transparent',
      })}
    >
      {icon(action.icon, c.secondary)}
      <Text style={{ flex: 1, fontSize: 15, color: c.text }}>
        {action.label}
      </Text>
    </Pressable>
  ));
  const container = {
    width: position?.width,
    padding: 6,
    borderRadius: 14,
    backgroundColor: c.surface,
    borderColor: c.border,
    borderWidth: 1,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    marginBottom: 8,
  };
  return (
    <>
      <View
        ref={button}
        collapsable={false}
        style={{
          position: 'absolute',
          [side]: 16,
          bottom: 24,
          opacity: position ? 0 : 1,
        }}
      >
        {pill(false)}
      </View>
      {position && (
        <InTreeOverlay fullScreen onRequestClose={close}>
          <Pressable
            accessible={false}
            onPress={close}
            style={{ position: 'absolute', inset: 0 }}
          />
          <View
            style={{
              position: 'absolute',
              [side]: position.edge,
              bottom: position.bottom,
              alignItems: left ? 'flex-start' : 'flex-end',
            }}
          >
            {!instant ? (
              <Animated.View
                style={[
                  container,
                  {
                    opacity: progress,
                    transformOrigin: left ? 'left bottom' : 'right bottom',
                    transform: [
                      {
                        scale: progress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.94, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <ScrollView style={{ maxHeight: position.maxHeight }}>
                  {rows}
                </ScrollView>
              </Animated.View>
            ) : (
              <View style={container}>
                <ScrollView style={{ maxHeight: position.maxHeight }}>
                  {rows}
                </ScrollView>
              </View>
            )}
            {pill(true)}
          </View>
        </InTreeOverlay>
      )}
    </>
  );
}
