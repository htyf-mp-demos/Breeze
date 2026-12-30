import React, { useEffect, useRef } from 'react';
import { Text } from '../ui/AppText';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { detailTheme } from './detailTheme';

/** 覆盖在章节列表上方的多选操作，离开选择时播放退出动画。 */
export function ChapterSelectionBar({
  visible,
  dark,
  count,
  total,
  busy,
  onCancel,
  onToggleAll,
  onDownload,
  onDelete,
  canDownload,
  canDelete,
  onCancelDownloads,
  english = false,
  cancelLabel = '取消下载',
  bottomInset = 0,
}: {
  onCancelDownloads?: () => void;
  english?: boolean;
  cancelLabel?: string;
  bottomInset?: number;
  visible: boolean;
  dark: boolean;
  count: number;
  total: number;
  busy: boolean;
  onCancel: () => void;
  onToggleAll: () => void;
  onDownload: () => void;
  onDelete: () => void;
  canDownload: boolean;
  canDelete: boolean;
}) {
  const motion = useRef(new Animated.Value(visible ? 1 : 0)).current,
    fade = useRef(new Animated.Value(visible ? 1 : 0)).current,
    colors = detailTheme(dark);
  useEffect(() => {
    const animation = Animated.timing(motion, {
      toValue: visible ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const opacity = Animated.timing(fade, {
      toValue: visible ? 1 : 0,
      duration: 160,
      useNativeDriver: true,
    });
    opacity.start();
    animation.start();
    return () => {
      animation.stop();
      opacity.stop();
    };
  }, [motion, fade, visible]);
  const action = (
    label: string,
    path: string,
    press: () => void,
    disabled: boolean,
    caption?: string,
    variant: 'ghost' | 'primary' | 'danger' = 'ghost',
  ) => {
    const tint =
      variant === 'primary'
        ? colors.background
        : variant === 'danger'
          ? colors.error
          : colors.text;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={press}
        hitSlop={4}
        style={{
          opacity: disabled ? 0.38 : 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          height: 30,
          borderRadius: 18,
          paddingHorizontal: caption ? 9 : 7,
          backgroundColor:
            variant === 'primary'
              ? colors.accent
              : variant === 'danger'
                ? colors.error + '17'
                : 'transparent',
        }}
      >
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Path d={path} fill={tint} />
        </Svg>
        {caption && (
          <Text
            numberOfLines={1}
            style={{ color: tint, fontSize: 12, fontWeight: '600' }}
          >
            {caption}
          </Text>
        )}
      </Pressable>
    );
  };
  const all = total > 0 && count === total;
  const toggle = english
    ? all
      ? 'Deselect all'
      : 'Select all'
    : all
      ? '取消全选'
      : '全选';
  const selected = english ? count + ' selected' : '已选 ' + count + ' 项';
  return (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={{
        position: 'absolute',
        left: 8,
        right: 8,
        bottom: 8 + bottomInset,
        alignItems: 'center',
        opacity: fade,
        transform: [
          {
            translateY: motion.interpolate({
              inputRange: [0, 1],
              outputRange: [46, 0],
            }),
          },
        ],
      }}
    >
      <View style={{ width: '100%', maxWidth: 560, alignItems: 'center' }}>
        <View
          style={{
            maxWidth: '100%',
            borderRadius: 999,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: dark ? '#211f26' : '#fdfbff',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingLeft: 12,
            paddingRight: 8,
            paddingVertical: 7,
            elevation: 4,
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 5,
            shadowOffset: { width: 0, height: 2 },
          }}
        >
          <Text
            numberOfLines={1}
            accessibilityLabel={english ? selected : '已选择 ' + count + ' 章'}
            style={{
              color: colors.accent,
              fontSize: 13,
              fontWeight: '600',
              marginHorizontal: 4,
            }}
          >
            {selected}
          </Text>
          <ScrollView
            horizontal
            bounces={false}
            showsHorizontalScrollIndicator={false}
            style={{ flexShrink: 1, flexGrow: 0 }}
            contentContainerStyle={{ alignItems: 'center', gap: 6 }}
          >
            {action(
              toggle,
              'M3 3h4v2H5v2H3zm6 0h6v2H9zm8 0h4v4h-2V5h-2zM3 9h2v6H3zm16 0h2v6h-2zM3 17h2v2h2v2H3zm6 2h6v2H9zm10-2h2v4h-4v-2h2zM7 7h10v10H7z',
              onToggleAll,
              busy || !total,
              toggle,
            )}
            {action(
              english ? 'Download selected' : '下载已选',
              'M5 20h14v-2H5zm7-3 5-5-1.41-1.41L13 13.17V3h-2v10.17l-2.59-2.58L7 12z',
              onDownload,
              busy || !canDownload,
              english ? 'Download' : '下载',
              'primary',
            )}
            {onCancelDownloads &&
              action(
                cancelLabel,
                'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-3 3.6L12 10.6 15 7.6 16.4 9 13.4 12 16.4 15 15 16.4 12 13.4 9 16.4 7.6 15 10.6 12 7.6 9z',
                onCancelDownloads,
                busy,
                cancelLabel,
                'danger',
              )}
            {action(
              english ? 'Delete selected downloads' : '删除已选下载',
              'M16 9v10H8V9h8m-1.5-6h-5l-1 1H5v2h14V4h-3.5zM6 7v12c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7z',
              onDelete,
              busy || !canDelete,
              english ? 'Delete' : '删除',
              'danger',
            )}
          </ScrollView>
          {action(
            english ? 'Close selection' : '取消选择',
            'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
            onCancel,
            busy,
          )}
        </View>
      </View>
    </Animated.View>
  );
}
