import {useCalm} from '../ui/useCalm';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Text } from '../ui/AppText';
import { Animated, Easing, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import Svg, { Path } from 'react-native-svg';
import jssdk from '@htyf-mp/js-sdk';
import { capsuleRightInset } from '../ui/capsule';
import { subscribeLayoutTransition } from '../navigation/layoutTransition';

function useEntranceHide(visible: boolean, hide: () => void) {
  const navigation =
    useNavigation<StackNavigationProp<{ Reader: undefined }>>();
  const latest = useRef(hide);
  latest.current = hide;
  const cancelled = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const cancel = useCallback(() => {
    cancelled.current = true;
    clear();
  }, [clear]);
  useLayoutEffect(() => {
    if (!visible) {
      cancel();
      return;
    }
    if (cancelled.current) return;
    let ready = false,
      moving = false;
    const schedule = () => {
      if (!ready || moving || cancelled.current || timer.current !== null)
        return;
      timer.current = setTimeout(() => {
        timer.current = null;
        if (cancelled.current || !navigation.isFocused()) return;
        cancelled.current = true;
        latest.current();
      }, 300);
    };
    const start = navigation.addListener('transitionStart', event => {
      if (event.data.closing) {
        cancel();
        return;
      }
      moving = true;
      clear();
    });
    const end = navigation.addListener('transitionEnd', event => {
      if (event.data.closing) return;
      moving = false;
      schedule();
    });
    const blur = navigation.addListener('blur', cancel);
    const frame = requestAnimationFrame(() => {
      ready = true;
      schedule();
    });
    return () => {
      start();
      end();
      blur();
      cancelAnimationFrame(frame);
      clear();
    };
  }, [navigation, visible, cancel, clear]);
  return cancel;
}

function SlidingBar({
  top = false,
  visible,
  instant,
  cancel,
  children,
}: {
  top?: boolean;
  visible: boolean;
  instant: boolean;
  cancel: () => void;
  children: React.ReactNode;
}) {
  const [height, setHeight] = useState(0);
  const [progress] = useState(() => new Animated.Value(visible ? 0 : 1));
  useLayoutEffect(() => {
    const toValue = visible ? 0 : 1;
    if (instant || height === 0) {
      progress.setValue(toValue);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue,
      duration: top ? 320 : 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [visible, instant, progress, top, height]);
  return (
    <Animated.View
      testID={top ? 'reader-title-bar' : 'reader-action-bar'}
      onLayout={e => setHeight(e.nativeEvent.layout.height)}
      pointerEvents={visible ? 'box-none' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      onTouchStart={cancel}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        ...(top ? { top: 0 } : { bottom: 0 }),
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, (top ? -1 : 1) * (height || 1024)],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function ReaderChrome({
  visible,
  covered,
  instant,
  onHide,
  title,
  back,
  dark,
  english,
  windowTop,
  topInset,
  leftInset,
  rightInset,
  children,
}: {
  visible: boolean;
  covered: boolean;
  instant: boolean;
  onHide: () => void;
  title: string;
  back: () => void;
  dark: boolean;
  english: boolean;
  windowTop: number;
  topInset: number;
  leftInset: number;
  rightInset: number;
  children: React.ReactNode;
}) {
  const cancel = useEntranceHide(visible && !covered, onHide);
  const c = useCalm(dark);
  const { width, height } = useWindowDimensions();
  const barHeight = Math.min(width, height) >= 600 ? 58 : 60;
  const [capsule, setCapsule] = useState(0);
  const measure = useCallback(() => {
    const row = {
      left: 0,
      top: windowTop,
      right: width,
      bottom: windowTop + barHeight,
    };
    setCapsule(capsuleRightInset(row, jssdk.getMenuButtonBoundingClientRect()));
  }, [width, windowTop, barHeight]);
  useEffect(() => {
    measure();
    const unsubscribe = subscribeLayoutTransition(measure);
    const timeout = setTimeout(measure, 330);
    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, [measure, visible, height]);
  return (
    <>
      <SlidingBar
        top
        visible={visible && !covered}
        instant={instant || covered}
        cancel={cancel}
      >
        <View
          style={{
            backgroundColor: c.surface + 'F0',
            borderBottomLeftRadius: 14,
            borderBottomRightRadius: 14,
            paddingTop: topInset,
            paddingLeft: leftInset,
            paddingRight: Math.max(rightInset + 12, capsule),
            borderBottomWidth: 1,
            borderColor: c.border,
            shadowColor: '#000',
            shadowOpacity: 0.14,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 3 },
            elevation: 4,
          }}
        >
          <View
            style={{
              height: barHeight,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={english ? 'Back' : '返回'}
              onPress={back}
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                marginHorizontal: 6,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? c.accent + '1f' : 'transparent',
              })}
            >
              <Svg width={22} height={22} viewBox="0 0 24 24">
                <Path
                  fill={c.text}
                  d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.42-1.41L7.83 13H20z"
                />
              </Svg>
            </Pressable>
            <ScrollView
              key={title}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flex: 1 }}
              contentContainerStyle={{
                paddingHorizontal: 14,
                alignItems: 'center',
              }}
            >
              <Text
                numberOfLines={1}
                style={{ color: c.text, fontSize: 20, fontWeight: '600' }}
              >
                {title}
              </Text>
            </ScrollView>
          </View>
        </View>
      </SlidingBar>
      <SlidingBar
        visible={visible && !covered}
        instant={instant || covered}
        cancel={cancel}
      >
        <View
          pointerEvents="box-none"
          style={{ paddingLeft: leftInset, paddingRight: rightInset }}
        >
          {children}
        </View>
      </SlidingBar>
    </>
  );
}
