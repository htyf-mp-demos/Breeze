import {useCalm} from '../ui/useCalm';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Text } from '../ui/AppText';
import { Pressable, Switch, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import { useSheetDismiss } from '../ui/useSheetDismiss';
import { SheetBackdrop } from '../ui/SheetBackdrop';
import {
  ReaderSettingsTheme,
  readerSettingsPalettes,
  useReaderSettingsPalette,
} from './readerSettingsTheme';
const paths = {
  previous: 'M6 18h2V6H6v12zm3.5-6 8.5 6V6z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  list: 'M4 5h2v2H4zm4 0h12v2H8zM4 11h2v2H4zm4 0h12v2H8zM4 17h2v2H4zm4 0h12v2H8z',
  settings:
    'M3 17v2h6v-2H3zm0-6v2h10v-2H3zm0-6v2h14V5H3zm16 10v2h-7v2h7v2h2v-6h-2zm-4-6v2h6v2h-6v2h-2V9zm4-6v2h-5v2h5v2h2V3z',
  next: 'M16 6h2v12h-2zM6 18l8.5-6L6 6z',
};
type Item = {
  label: string;
  icon: keyof typeof paths;
  disabled?: boolean;
  onPress: () => void;
};
export function ReaderControlBar({
  busy,
  hasPrevious,
  hasNext,
  onPrevious,
  onHome,
  onChapters,
  onSettings,
  onNext,
  children,
  english = false,
  dark = false,
  bottomInset = 0,
}: {
  english?: boolean;
  busy: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onHome: () => void;
  onChapters: () => void;
  onSettings: () => void;
  onNext: () => void;
  children: React.ReactNode;
  dark?: boolean;
  bottomInset?: number;
}) {
  const c = useCalm(dark);
  const { width, height } = useWindowDimensions(),
    compact = width >= 600 && height <= 600,
    wide = width >= 840;
  const labels = english
    ? [
        'Previous chapter',
        'Back to home',
        'Select chapter',
        'Reader settings',
        'Next chapter',
      ]
    : ['上一章', '返回首页', '选择章节', '阅读', '下一章'];
  const items: Item[] = [
    {
      label: labels[0],
      icon: 'previous',
      disabled: busy || !hasPrevious,
      onPress: onPrevious,
    },
    { label: labels[1], icon: 'home', onPress: onHome },
    { label: labels[2], icon: 'list', disabled: busy, onPress: onChapters },
    { label: labels[3], icon: 'settings', onPress: onSettings },
    {
      label: labels[4],
      icon: 'next',
      disabled: busy || !hasNext,
      onPress: onNext,
    },
  ];
  const surface = {
    backgroundColor: c.surface + 'F0',
    borderWidth: 1,
    borderColor: c.border,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  };
  const buttons = (
    <View
      style={{
        ...surface,
        maxWidth: wide ? Math.min(720, Math.max(380, width * 0.56)) : '100%',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 26,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {items.map((item, i) => (
        <React.Fragment key={item.icon}>
          {(i === 1 || i === 4) && (
            <View
              style={{
                width: 1,
                height: 18,
                marginHorizontal: 4,
                backgroundColor: c.border,
              }}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ disabled: !!item.disabled }}
            disabled={item.disabled}
            onPress={item.onPress}
            style={({ pressed }) => ({
              width: 44,
              flexShrink: 1,
              height: 42,
              marginLeft: i === 2 || i === 3 ? 2 : 0,
              borderRadius: 21,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? c.accent + '1f' : 'transparent',
              opacity: item.disabled ? 0.45 : 1,
            })}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path d={paths[item.icon]} fill={c.secondary} />
            </Svg>
          </Pressable>
        </React.Fragment>
      ))}
    </View>
  );
  const maxWidth = wide
    ? Math.min(980, Math.max(560, width * (width >= 1200 ? 0.62 : 0.74)))
    : undefined;
  const slider = (
    <View
      style={{
        ...surface,
        height: 52,
        paddingHorizontal: 12,
        borderRadius: 26,
        flexDirection: 'row',
        alignItems: 'center',
        ...(compact
          ? { flex: 1, marginLeft: 12 }
          : { width: '100%', marginTop: 12, maxWidth }),
      }}
    >
      {children}
    </View>
  );
  return (
    <View
      pointerEvents="box-none"
      style={{
        marginHorizontal: 10,
        paddingBottom: 6 + Math.max(0, bottomInset),
        alignItems: 'center',
      }}
    >
      {compact ? (
        <View
          style={{
            width: '100%',
            maxWidth,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          {buttons}
          {slider}
        </View>
      ) : (
        <>
          {buttons}
          {slider}
        </>
      )}
    </View>
  );
}
export type ReaderSettingsTab = 'read' | 'gesture' | 'info' | 'comic';
export function ReaderSettingsSheet({
  visible,
  onClose,
  tab,
  onTabChange,
  children,
  dark = false,
  bottomInset = 0,
  leftInset = 0,
  rightInset = 0,
  allowComic = true,
}: {
  visible: boolean;
  onClose: () => void;
  tab: ReaderSettingsTab;
  onTabChange: (tab: ReaderSettingsTab) => void;
  children: React.ReactNode;
  dark?: boolean;
  bottomInset?: number;
  leftInset?: number;
  rightInset?: number;
  allowComic?: boolean;
}) {
  const palette = dark
    ? readerSettingsPalettes.dark
    : readerSettingsPalettes.light;
  const { sheet, close, onClosed } = useSheetDismiss(onClose, visible);
  const [containerHeight, setContainerHeight] = useState(0),
    [containerWidth, setContainerWidth] = useState(0),
    [tabsHeight, setTabsHeight] = useState(0);
  const offsets = useRef<Partial<Record<ReaderSettingsTab, number>>>({});
  useEffect(() => {
    if (!visible) offsets.current = {};
  }, [visible]);
  const scrollKey = `${tab}:${containerWidth || 'unmeasured'}:${leftInset}:${rightInset}`;
  // Each tab owns its offset. A fresh value is supplied only when the native
  // scroll view is recreated, so ordinary setting changes do not jump it back.
  const initialOffset = useMemo(
    () => ({ x: 0, y: offsets.current[tab] || 0 }),
    [scrollKey, tab, visible],
  );
  const scrollMaxHeight =
    containerHeight > 0 && tabsHeight > 0
      ? Math.max(0, containerHeight * 0.7 - tabsHeight - 28)
      : undefined;
  const tabs: ReadonlyArray<{ key: ReaderSettingsTab; label: string }> = [
    { key: 'read', label: '阅读' },
    { key: 'gesture', label: '手势' },
    { key: 'info', label: '信息条' },
    ...(allowComic ? [{ key: 'comic' as const, label: '本漫' }] : []),
  ];
  return (
    <InTreeOverlay fullScreen visible={visible} onRequestClose={close}>
      <ReaderSettingsTheme.Provider value={palette}>
        <View
          style={{ flex: 1 }}
          onLayout={event => {
            const { width, height } = event.nativeEvent.layout;
            setContainerHeight(height);
            if (width > 0) setContainerWidth(width);
          }}
        >
          <BottomSheet
            ref={sheet}
            backdropComponent={props => (
              <SheetBackdrop {...props} label="关闭阅读设置" />
            )}
            accessible={false}
            index={0}
            snapPoints={['70%']}
            enableDynamicSizing={false}
            enableContentPanningGesture={false}
            enablePanDownToClose
            onClose={onClosed}
            backgroundStyle={{
              backgroundColor: palette.surface,
              borderRadius: 24,
            }}
            handleIndicatorStyle={{
              backgroundColor: palette.handle,
              width: 40,
            }}
          >
            <View style={{ flex: 1, minHeight: 0 }}>
              <View
                accessibilityRole="tablist"
                onLayout={event =>
                  setTabsHeight(event.nativeEvent.layout.height)
                }
                style={{
                  paddingLeft: leftInset + 16,
                  paddingRight: rightInset + 16,
                  flexDirection: 'row',
                }}
              >
                {tabs.map(item => (
                  <Pressable
                    key={item.key}
                    accessibilityRole="tab"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: tab === item.key }}
                    onPress={() => onTabChange(item.key)}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      paddingVertical: 12,
                      borderBottomWidth: tab === item.key ? 3 : 0,
                      borderBottomColor: palette.accent,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: tab === item.key ? '700' : '500',
                        color:
                          tab === item.key ? palette.accent : palette.secondary,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <BottomSheetScrollView
                key={scrollKey}
                contentOffset={initialOffset}
                onScroll={event => {
                  offsets.current[tab] = Math.max(
                    0,
                    event.nativeEvent.contentOffset.y,
                  );
                }}
                style={{ flex: 1, minHeight: 0, maxHeight: scrollMaxHeight }}
                showsVerticalScrollIndicator
                persistentScrollbar
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  width: containerWidth || undefined,
                  paddingLeft: leftInset + 16,
                  paddingRight: rightInset + 16,
                  paddingTop: 8,
                  paddingBottom: Math.max(24, bottomInset + 12),
                }}
              >
                <View
                  style={{
                    width: containerWidth
                      ? Math.max(
                          0,
                          containerWidth - leftInset - rightInset - 32,
                        )
                      : undefined,
                    gap: 8,
                  }}
                >
                  {children}
                </View>
              </BottomSheetScrollView>
            </View>
          </BottomSheet>
        </View>
      </ReaderSettingsTheme.Provider>
    </InTreeOverlay>
  );
}

/** 面板中统一使用可触达的选项卡，长文案可换行。 */
export function ReaderSettingButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const palette = useReaderSettingsPalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        flexBasis: '48%',
        flexGrow: 1,
        minHeight: 48,
        paddingHorizontal: 14,
        paddingVertical: 11,
        borderRadius: 12,
        backgroundColor: palette.card,
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: '600', color: palette.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** 展示源版可直接点选的阅读/翻页模式，并向辅助技术报告选中项。 */
export function ReaderSettingChoices<T extends string>({
  title,
  value,
  options,
  onChange,
}: {
  title: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  const palette = useReaderSettingsPalette();
  return (
    <View style={{ flexBasis: '100%', gap: 10, marginBottom: 10 }}>
      <Text style={{ fontSize: 14, fontWeight: '700', color: palette.text }}>
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {options.map(option => (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: option.value === value }}
            onPress={() => {
              if (option.value !== value) onChange(option.value);
            }}
            style={{
              minHeight: 40,
              justifyContent: 'center',
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 20,
              borderWidth: option.value === value ? 1.5 : 1,
              borderColor:
                option.value === value ? palette.accent : palette.border,
              backgroundColor:
                option.value === value ? palette.selected : palette.card,
            }}
          >
            <Text
              style={{
                color:
                  option.value === value ? palette.accentText : palette.text,
                fontWeight: option.value === value ? '700' : '500',
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** 与源端设置卡一致的开关及说明。 */
export function ReaderSettingSwitch({
  title,
  subtitle,
  value,
  onChange,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const palette = useReaderSettingsPalette();
  return (
    <View
      style={{
        flexBasis: '100%',
        minHeight: 64,
        paddingLeft: 12,
        paddingRight: 8,
        paddingVertical: 8,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: palette.border,
        backgroundColor: palette.card,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: palette.text }}>
          {title}
        </Text>
        <Text style={{ fontSize: 12, color: palette.secondary, marginTop: 3 }}>
          {subtitle}
        </Text>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#aaa3ae', true: palette.accent }}
      />
    </View>
  );
}
