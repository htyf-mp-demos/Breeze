import {useCalm} from '../ui/useCalm';
import { SelectionSheet } from '../ui/SelectionSheet';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import Svg, { Path } from 'react-native-svg';
import React, { useEffect, useState } from 'react';
import { Text } from '../ui/AppText';
import { Animated, ScrollView, Pressable, View } from 'react-native';

/** 对应搜索结果的悬浮菜单；跳页在确认后交给调用方执行。 */
export function SearchResultActions({
  page,
  disabled,
  onTop,
  onJump,
  onBookmark,
  onSubscribe,
  subscribed = false,
  english = false,
  leftHand = false,
  dark = false,
}: {
  dark?: boolean;
  page: number;
  disabled: boolean;
  onTop: () => void;
  onJump: (page: number) => void;
  onBookmark?: () => void;
  onSubscribe?: () => void;
  subscribed?: boolean;
  english?: boolean;
  leftHand?: boolean;
}) {
  const [expanded, setExpanded] = useState(false),
    [editing, setEditing] = useState(false),
    [value, setValue] = useState('');
  const jump = (closeInvalid = false) => {
    const next = /^\d+$/.test(value) ? Number(value) : NaN;
    if (!Number.isSafeInteger(next)) {
      if (closeInvalid) setEditing(false);
      return;
    }
    setEditing(false);
    onJump(next);
  };
  const subscriptionLabel = subscribed
    ? english
      ? 'Unsubscribe'
      : '取消订阅'
    : english
      ? 'Subscribe to this search'
      : '订阅此搜索';
  const colors = useCalm(dark);
  const [rotation] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(rotation, {
      toValue: expanded ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [expanded, rotation]);
  const surface = {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  };
  const button = {
    ...surface,
    width: 56,
    height: 56,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  const actions = [
    {
      label: english ? 'Back to top' : '返回顶部',
      icon: 'M4 3h16v2H4zm7 18V10.83l-4.59 4.58L5 14l7-7 7 7-1.41 1.41L13 10.83V21z',
      click: onTop,
      color: colors.text,
      disabled: false,
    },
    {
      label: english ? 'Jump to page' : '跳转页码',
      icon: 'M4 6h2v12H4zm5 11 8-5-8-5zm9-11h2v12h-2z',
      click: () => {
        setValue(String(page));
        setEditing(true);
      },
      color: colors.text,
      disabled,
    },
    {
      label: subscriptionLabel,
      icon: subscribed
        ? 'M12 22a2 2 0 002-2h-4a2 2 0 002 2zm6-6v-5c0-3.1-1.63-5.64-4.5-6.32V3.5a1.5 1.5 0 00-3 0v1.18C7.64 5.36 6 7.89 6 11v5l-2 2v1h16v-1zM4 11a8 8 0 013-6.25L5.7 3.2A10 10 0 002 11zm16 0h2a10 10 0 00-3.7-7.8L17 4.75A8 8 0 0120 11z'
        : 'M12 22a2 2 0 002-2h-4a2 2 0 002 2zm6-6v-5c0-3.1-1.63-5.64-4.5-6.32V3.5a1.5 1.5 0 00-3 0v1.18C7.64 5.36 6 7.89 6 11v5l-2 2v1h16v-1zm-2 1H8v-6a4 4 0 018 0z',
      click: onSubscribe,
      color: subscribed ? colors.accent : colors.text,
      disabled,
    },
    {
      label: english ? 'Add search bookmark' : '添加搜索书签',
      icon: 'M5 3h9v2H7v13l5-2 5 2v-7h2v10l-7-3-7 3zM17 2h2v3h3v2h-3v3h-2V7h-3V5h3z',
      click: onBookmark,
      color: colors.accent,
      disabled,
    },
  ].reverse();
  return (
    <>
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          ...(leftHand ? { left: 16 } : { right: 16 }),
          bottom: 16,
          maxHeight: '95%',
          alignItems: leftHand ? 'flex-start' : 'flex-end',
        }}
      >
        {expanded && (
          <ScrollView
            style={{ flexShrink: 1, marginBottom: 12 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              gap: 8,
              alignItems: leftHand ? 'flex-start' : 'flex-end',
            }}
          >
            {actions.map(
              ({ label, icon, click, color, disabled: inactive }) =>
                click && (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    disabled={inactive}
                    onPress={() => {
                      setExpanded(false);
                      click();
                    }}
                    style={{
                      flexDirection: leftHand ? 'row-reverse' : 'row',
                      alignItems: 'center',
                      gap: 10,
                      opacity: inactive ? 0.45 : 1,
                    }}
                  >
                    <View
                      style={{
                        ...surface,
                        borderRadius: 12,
                        paddingHorizontal: 12,
                        paddingVertical: 9,
                      }}
                    >
                      <Text style={{ color: colors.text, fontSize: 14 }}>
                        {label}
                      </Text>
                    </View>
                    <View style={{ ...button, borderRadius: 14 }}>
                      <Svg width={24} height={24} viewBox="0 0 24 24">
                        <Path d={icon} fill={color} />
                      </Svg>
                    </View>
                  </Pressable>
                ),
            )}
          </ScrollView>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            expanded
              ? english
                ? 'Close menu'
                : '关闭结果菜单'
              : english
                ? 'Results menu'
                : '结果菜单'
          }
          onPress={() => setExpanded(old => !old)}
          style={{ ...button, borderRadius: 18 }}
        >
          <Animated.View
            style={{
              transform: [
                {
                  rotate: rotation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '180deg'],
                  }),
                },
              ],
            }}
          >
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path
                fill={colors.accent}
                d={
                  expanded
                    ? 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z'
                    : 'M3 5h18v2H3zm0 6h18v2H3zm0 6h18v2H3z'
                }
              />
            </Svg>
          </Animated.View>
        </Pressable>
      </View>
      <SelectionSheet
        dark={dark}
        visible={editing}
        onClose={() => setEditing(false)}
        closeLabel={english ? 'Close page selector' : '关闭跳页弹窗'}
        header={
          <Text
            style={{
              fontSize: 20,
              fontWeight: '600',
              color: colors.text,
            }}
          >
            {english ? 'Jump to page' : '跳转'}
          </Text>
        }
        footer={
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={english ? 'Cancel' : '取消'}
              onPress={() => setEditing(false)}
              style={{ padding: 12 }}
            >
              <Text style={{ color: colors.accent }}>
                {english ? 'Cancel' : '取消'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={english ? 'Confirm' : '确定'}
              onPress={() => jump(true)}
              style={{ padding: 12 }}
            >
              <Text style={{ color: colors.accent }}>
                {english ? 'Confirm' : '确定'}
              </Text>
            </Pressable>
          </View>
        }
      >
        <BottomSheetTextInput
          autoFocus
          accessibilityLabel={english ? 'Page' : '页码'}
          value={value}
          keyboardType="number-pad"
          onChangeText={text => setValue(text.replace(/\D/g, ''))}
          onSubmitEditing={() => jump()}
          style={{
            borderBottomWidth: 1,
            borderBottomColor: '#777',
            marginTop: 16,
            color: colors.text,
            fontSize: 16,
          }}
        />
      </SelectionSheet>
    </>
  );
}
