import {useCalm} from '../ui/useCalm';
import messages from '../ui/infoMessages.json';
import React from 'react';
import { Text } from '../ui/AppText';
import { AccessibilityInfo, Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
export type MainTab = 'home' | 'cloud' | 'shelf' | 'discover' | 'more';
const allTabs: readonly [MainTab, string, string][] = [
  [
    'home',
    '首页',
    'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8zm-3-2v-7.18l5-4.5 5 4.5V18h-1v-6H8v6z',
  ],
  [
    'cloud',
    '云收藏',
    'M19.35 10.04A7.5 7.5 0 0 0 5.26 8.58 6 6 0 0 0 6 20h13a5 5 0 0 0 .35-9.96zM19 18H6a4 4 0 0 1-.28-7.99l1.18-.08.5-1.08a5.5 5.5 0 0 1 10.01 1.7l.25 1.44 1.46.05A3 3 0 0 1 19 18z',
  ],
  [
    'shelf',
    '书架',
    'M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5C10.55 4.9 8.45 4.5 6.5 4.5S2.45 4.9 1 6v12.5c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 18.3 5.05 18 6.5 18c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1 .1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 11.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5z',
  ],
  [
    'discover',
    '发现',
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm-4.5-3.5 6.8-2.2 2.2-6.8-6.8 2.2zm4.5-5.6a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z',
  ],
  [
    'more',
    '更多',
    'M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 16h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z',
  ],
];
/** 源端按滑动距离在 60 fps 下取整到 18–25 帧，允许动画中途改变目标。 */
export function navMotion(distance: number) {
  const far = Math.min(1, Math.max(0, (distance - 1) / 3));
  return {
    duration:
      (Math.round((18 + 7 * far) * Math.min(1, Math.sqrt(distance))) * 1000) /
      60,
    x1: 0.28 + 0.04 * far,
    x2: 0.22 + 0.06 * far,
  };
}

function TabButton({
  item,
  selected,
  onSelect,
  color,
  instant,
  legacy,
}: {
  item: (typeof allTabs)[number];
  selected: boolean;
  onSelect: (id: MainTab) => void;
  color: string;
  instant: boolean;
  legacy: boolean;
}) {
  const [id, label, path] = item;
  const [scale] = React.useState(() => new Animated.Value(1));
  const press = (down: boolean) =>
    Animated.timing(scale, {
      toValue: down ? 0.9 : 1,
      duration: instant ? 0 : down ? 75 : 130,
      useNativeDriver: true,
    }).start();
  const size = legacy ? 24 : 23;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      onPress={() => onSelect(id)}
      style={{
        flex: 1,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d={path} fill={color} fillRule="evenodd" />
        </Svg>
      </Animated.View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontSize: 11.5, fontWeight: '500', lineHeight: 15, color }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** 根视图已扣除系统下边距。悬浮样式只补齐至 8 点，旧版保持贴底。 */
export function MainNavigation({
  selected,
  onSelect,
  dark = false,
  legacy = false,
  instant = false,
  locale='zh_CN',
  visible,
  bottomInset = 0,
}: {
  selected: MainTab;
  onSelect: (tab: MainTab) => void;
  dark?: boolean;
  legacy?: boolean;
  instant?: boolean;
  locale?:keyof typeof messages;
  visible?: readonly MainTab[];
  bottomInset?: number;
}) {
  const tabs=visible?allTabs.filter(([key])=>visible.includes(key)):allTabs;
  const index = Math.max(0,tabs.findIndex(([key]) => key === selected));
  const [position] = React.useState(() => new Animated.Value(index));
  const [width, setWidth] = React.useState(0),
    [reduced, setReduced] = React.useState(false);
  const {accent,text,bg,surface}=useCalm(dark);
  React.useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (alive) setReduced(value);
    });
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced,
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  React.useEffect(() => {
    let active = true;
    position.stopAnimation(value => {
      if (!active) return;
      if (instant || reduced) {
        position.setValue(index);
        return;
      }
      const motion = navMotion(Math.abs(value - index));
      Animated.timing(position, {
        toValue: index,
        duration: motion.duration,
        easing: Easing.bezier(motion.x1, 0, motion.x2, 1),
        useNativeDriver: true,
      }).start();
    });
    return () => {
      active = false;
      position.stopAnimation();
    };
  }, [position, index, instant, reduced]);
  return (
    <View
      style={{
        paddingHorizontal: legacy ? 0 : 12,
        paddingTop: legacy ? 0 : 8,
        paddingBottom: legacy ? 0 : Math.max(0, 8 - bottomInset),
        alignItems: 'center',
        backgroundColor: bg,
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: legacy ? undefined : tabs.length * 78 + 8,
          padding: legacy ? 0 : 4,
          borderRadius: legacy ? 0 : 31,
          backgroundColor: surface,
          shadowColor: '#0f172a',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: legacy ? 0 : dark ? 0.28 : 0.08,
          shadowRadius: 11,
          elevation: legacy ? 0 : 5,
        }}
      >
        <View
          accessibilityRole="tablist"
          onLayout={e => setWidth(e.nativeEvent.layout.width)}
          style={{ height: legacy ? 60 : 54, flexDirection: 'row' }}
        >
          {width > 0 && (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: width / tabs.length,
                height: legacy ? 4 : 54,
                borderRadius: legacy ? 2 : 27,
                backgroundColor: legacy
                  ? accent
                  : dark
                    ? accent+'38'
                    : accent+'21',
                transform: [
                  {
                    translateX: Animated.multiply(
                      position,
                      width / tabs.length,
                    ),
                  },
                ],
              }}
            />
          )}
          {tabs.map(item => (
            <TabButton
              key={item[0]}
              item={[item[0],messages[locale].navigation[item[0]],item[2]]}
              selected={selected === item[0]}
              onSelect={onSelect}
              legacy={legacy}
              instant={instant || reduced}
              color={selected === item[0] ? accent : text}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
