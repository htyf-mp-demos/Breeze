import React, { useState } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import { SheetBackdrop } from '../ui/SheetBackdrop';
import { useSheetDismiss } from '../ui/useSheetDismiss';

import messages from '../ui/infoMessages.json';

/** 长错误保留完整内容，并在有限高度内滚动。 */
export function DownloadFailureSheet({
  message,
  onClose,
  dark = false,
  locale = 'zh_CN',
}: {
  locale?: keyof typeof messages;
  message: string | null;
  onClose: () => void;
  dark?: boolean;
}) {
  const t = messages[locale];
  const visible = message !== null,
    { sheet, close, onClosed } = useSheetDismiss(onClose, visible),
    insets = useSafeAreaInsets(),
    [height, setHeight] = useState(0),
    [header, setHeader] = useState(0),
    [footer, setFooter] = useState(0);
  const colors = dark
    ? {
        surface: '#2b2930',
        text: '#e6e0e9',
        accent: '#d0bcff',
        handle: '#938f99',
      }
    : {
        surface: '#fdfbff',
        text: '#1d1b20',
        accent: '#6750a4',
        handle: '#c5beca',
      };
  const maxHeight =
    height > 0 && header > 0 && footer > 0
      ? Math.max(0, height * 0.65 - header - footer - 28)
      : undefined;
  return (
    <InTreeOverlay fullScreen visible={visible} onRequestClose={close}>
      <View
        style={{ flex: 1 }}
        onLayout={event => setHeight(event.nativeEvent.layout.height)}
      >
        <BottomSheet
          ref={sheet}
          accessible={false}
          index={0}
          snapPoints={['65%']}
          enableDynamicSizing={false}
          enableContentPanningGesture={false}
          enablePanDownToClose
          onClose={onClosed}
          backdropComponent={props => (
            <SheetBackdrop {...props} label={t.download.closeError} />
          )}
          backgroundStyle={{
            backgroundColor: colors.surface,
            borderRadius: 24,
          }}
          handleIndicatorStyle={{ backgroundColor: colors.handle, width: 40 }}
        >
          <View style={{ flex: 1, minHeight: 0 }}>
            <View
              onLayout={event => setHeader(event.nativeEvent.layout.height)}
              style={{ paddingHorizontal: 24, paddingVertical: 12 }}
            >
              <Text
                style={{ fontSize: 20, fontWeight: '600', color: colors.text }}
              >
                {t.download.failed}
              </Text>
            </View>
            <BottomSheetScrollView
              style={{ flex: 1, minHeight: 0, maxHeight }}
              contentContainerStyle={{
                paddingHorizontal: 24,
                paddingBottom: 16,
              }}
            >
              <Text selectable style={{ fontSize: 15, color: colors.text }}>
                {message}
              </Text>
            </BottomSheetScrollView>
            <View
              onLayout={event => setFooter(event.nativeEvent.layout.height)}
              style={{
                paddingHorizontal: 24,
                paddingBottom: Math.max(24, insets.bottom + 12),
                alignItems: 'flex-end',
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.ok}
                onPress={() => close()}
                style={{ padding: 12 }}
              >
                <Text style={{ color: colors.accent }}>{t.ok}</Text>
              </Pressable>
            </View>
          </View>
        </BottomSheet>
      </View>
    </InTreeOverlay>
  );
}
