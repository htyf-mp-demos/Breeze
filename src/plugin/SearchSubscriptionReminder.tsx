import {useCalm} from '../ui/useCalm';
import React, { useEffect, useRef, useState } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import type { StringStorage } from './configRoutes';
const key = 'search:subscriptionSortReminderCompleted:v1';

export function SearchSubscriptionReminder({
  storage,
  dark,
  english,
  onCancel,
  onConfirm,
}: {
  storage: StringStorage;
  dark: boolean;
  english: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const c = useCalm(dark);
  const [first] = useState(() => storage.getString(key) !== 'true');
  const [seconds, setSeconds] = useState(first ? 5 : 0);
  const done = useRef(false);
  useEffect(() => {
    if (!first) return;
    let remaining = 5;
    const timer = setInterval(() => {
      remaining--;
      setSeconds(remaining);
      if (!remaining) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [first]);
  const cancel = () => {
    if (!done.current) {
      done.current = true;
      onCancel();
    }
  };
  const confirm = () => {
    if (done.current || seconds) return;
    if (first) storage.set(key, 'true');
    done.current = true;
    onConfirm();
  };
  const warning = dark ? '#FBBF24' : '#92400E';
  const label = english ? 'Confirm' : '确定';
  return (
    <InTreeOverlay visible onRequestClose={cancel}>
      <View
        style={{
          flex: 1,
          padding: 20,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Pressable
          accessible={false}
          onPress={cancel}
          style={{ position: 'absolute', inset: 0, backgroundColor: '#0007' }}
        />
        <View
          style={{
            backgroundColor: c.surface,
            width: '100%',
            maxWidth: 460,
            maxHeight: '85%',
            padding: 20,
            borderRadius: 22,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path fill={warning} d="M3 6h18v2H3zm0 5h12v2H3zm0 5h6v2H3z" />
            </Svg>
            <Text
              accessibilityRole="header"
              style={{
                flex: 1,
                fontSize: 18,
                fontWeight: '700',
                color: c.text,
              }}
            >
              {english ? 'Check the sort order first' : '订阅前请确认排序'}
            </Text>
          </View>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ gap: 10 }}
          >
            <Text
              style={{
                padding: 12,
                borderRadius: 14,
                backgroundColor: dark ? '#FBBF241A' : '#FFFBEB',
                color: warning,
                fontSize: 15,
                lineHeight: 22,
              }}
            >
              {english
                ? 'If this source supports sorting, switch it to "Time (newest to oldest)" first. Otherwise the newest content may not be on page 1 and updates cannot be detected.'
                : '如果该图源支持排序，请先把排序切换为「按时间从新到旧」。否则最新内容不一定排在第 1 页，更新就检测不到。'}
            </Text>
            {first && (
              <Text style={{ color: c.secondary, fontSize: 13 }}>
                {english
                  ? 'Read carefully (5 s until you can confirm)'
                  : '请仔细阅读（5 秒后可确认）'}
              </Text>
            )}
          </ScrollView>
          <View
            style={{
              flexDirection: 'row',
              gap: 10,
              justifyContent: 'flex-end',
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={cancel}
              style={{ padding: 12 }}
            >
              <Text style={{ color: c.secondary }}>
                {english ? 'Cancel' : '取消'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ disabled: seconds > 0 }}
              disabled={seconds > 0}
              onPress={confirm}
              style={{
                opacity: seconds ? 0.45 : 1,
                paddingHorizontal: 20,
                minHeight: 44,
                justifyContent: 'center',
                borderRadius: 14,
                backgroundColor: c.accent,
              }}
            >
              <Text
                style={{ fontWeight: '600', color: c.accentFg }}
              >
                {seconds ? seconds + ' s' : label}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </InTreeOverlay>
  );
}
