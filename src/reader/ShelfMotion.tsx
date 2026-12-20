import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';

/** 对应 Flutter 路径过渡，位移单位为逻辑点。保留上一层列表 220ms，禁止其接收触摸与辅助焦点。 */
export function ShelfMotion({
  path,
  children,
  instant = false,
}: {
  path: readonly { id: string }[];
  children: React.ReactNode;
  instant?: boolean;
}) {
  const key = JSON.stringify(path.map(folder => folder.id));
  const [reduce, setReduce] = useState(false);
  const [progress] = useState(() => new Animated.Value(1));
  const current = { key, depth: path.length, children };
  const last = useRef(current);
  const [old, setOld] = useState<typeof current | null>(null);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (alive) setReduce(value);
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduce,
    );
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
  useLayoutEffect(() => {
    const previous = last.current;
    last.current = current;
    if (reduce || instant) {
      progress.stopAnimation();
      progress.setValue(1);
      setOld(null);
      return;
    }
    if (previous.key === key) return;
    progress.stopAnimation();
    setOld(previous);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 220,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) setOld(value => (value === previous ? null : value));
    });
  });
  useEffect(() => () => progress.stopAnimation(), [progress]);
  const entering = !old || path.length > old.depth;
  const layer = (item: typeof current, out: boolean) => {
    // 原版 easeOutCubic 与两个不同区间的 easeOut 使用同一个线性时钟。
    const curve = (end: number, from: number, to: number, fade = false) =>
      progress.interpolate({
        inputRange: [0, end],
        outputRange: [from, to],
        easing: fade
          ? Easing.bezier(0, 0, 0.58, 1)
          : Easing.bezier(0.215, 0.61, 0.355, 1),
        extrapolate: 'clamp',
      });
    return (
      <Animated.View
        key={item.key}
        pointerEvents={out ? 'none' : 'auto'}
        accessibilityElementsHidden={out}
        importantForAccessibility={out ? 'no-hide-descendants' : 'auto'}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          zIndex: out === entering ? 0 : 1,
          opacity: out ? curve(0.75, 1, 0, true) : curve(0.85, 0, 1, true),
          transform: [
            {
              translateX: out
                ? curve(1, 0, entering ? -48 : 56)
                : curve(1, entering ? 48 : -36, 0),
            },
            {
              scale: out
                ? curve(1, 1, entering ? 0.97 : 1)
                : curve(1, entering ? 1 : 0.98, 1),
            },
          ],
        }}
      >
        {item.children}
      </Animated.View>
    );
  };
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      {old && old.key !== key && layer(old, true)}
      {layer(current, false)}
    </View>
  );
}
