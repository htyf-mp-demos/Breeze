import React, { useState, useRef } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View, ScrollView, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { InTreeOverlay } from '../ui/InTreeOverlay';

type Row = { id: string; name: string; count: number; custom: boolean };
export type OrderOptions = {
  rows: Row[];
  cover?: (id: string, width: number, height: number) => React.ReactNode;
  english: boolean;
  apply: (ids: string[] | null) => void;
};

export function FolderOrderDialog({
  options,
  dark,
  close,
}: {
  options: OrderOptions;
  dark: boolean;
  close: () => void;
}) {
  const { rows, cover, english: en, apply } = options;
  const [draft, setDraft] = useState(rows);
  const [active, setActive] = useState('');
  const drag = useRef<{ id: string; start: number; index: number } | null>(
    null,
  );
  const height = useWindowDimensions().height;
  const color = dark ? '#e6e0e9' : '#1d1b20',
    accent = dark ? '#d0bcff' : '#6750a4',
    muted = dark ? '#cac4d0' : '#49454f';
  const changed = draft.some((r, i) => r.custom || r.id !== rows[i]?.id);
  const move = (id: string, to: number) =>
    setDraft(old => {
      const from = old.findIndex(r => r.id === id);
      if (from === to || from < 0 || to < 0 || to >= old.length) return old;
      const next = old.slice();
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  const start = (id: string, index: number, y: number) => {
    drag.current = { id, index, start: y };
    setActive(id);
  };
  const end = () => {
    drag.current = null;
    setActive('');
  };
  const update = (y: number) => {
    const d = drag.current;
    if (d)
      move(
        d.id,
        Math.max(
          0,
          Math.min(draft.length - 1, d.index + Math.round((y - d.start) / 68)),
        ),
      );
  };
  const action = (
    label: string,
    press: () => void,
    disabled = false,
    primary = false,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={press}
      style={{
        opacity: disabled ? 0.4 : 1,
        borderRadius: 22,
        padding: 12,
        backgroundColor: primary ? accent : 'transparent',
      }}
    >
      <Text
        style={{
          color: primary ? (dark ? '#381e72' : 'white') : accent,
          fontWeight: '600',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
  return (
    <InTreeOverlay onRequestClose={close}>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 18,
        }}
      >
        <Pressable
          accessibilityLabel={en ? 'Dismiss' : '关闭排序'}
          onPress={close}
          style={{ position: 'absolute', inset: 0, backgroundColor: '#0007' }}
        />
        <View
          style={{
            width: '100%',
            maxWidth: 460,
            maxHeight: '96%',
            borderRadius: 26,
            padding: 18,
            backgroundColor: dark ? '#211f26' : '#faf8fc',
          }}
        >
          <Text style={{ fontSize: 21, fontWeight: '600', color }}>
            {en ? 'Reorder folders' : '文件夹排序'}
          </Text>
          <Text style={{ fontSize: 13, color: muted, marginVertical: 10 }}>
            {en
              ? 'Drag the handle or long-press a row to reorder folders here'
              : '拖动右侧手柄或长按行调整当前目录的文件夹顺序'}
          </Text>
          <ScrollView
            scrollEnabled={!active}
            style={{
              flexShrink: 1,
              maxHeight: Math.max(120, Math.min(460, height - 320)),
            }}
            onTouchMove={e => update(e.nativeEvent.pageY)}
            onTouchEnd={end}
            onTouchCancel={end}
          >
            {draft.map((r, i) => (
              <View
                key={r.id}
                style={{
                  height: 68,
                  borderRadius: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor:
                    active === r.id
                      ? dark
                        ? '#4f378b'
                        : '#e8def8'
                      : 'transparent',
                }}
              >
                <Pressable
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    height: 68,
                  }}
                  onLongPress={e => start(r.id, i, e.nativeEvent.pageY)}
                >
                  <View
                    style={{
                      width: 30,
                      height: 40,
                      overflow: 'hidden',
                      borderRadius: 5,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {cover?.(r.id, 30, 40) ?? (
                      <Svg width={24} height={24} viewBox="0 0 24 24">
                        <Path
                          fill={accent}
                          d="M2 6a2 2 0 0 1 2-2h6l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"
                        />
                      </Svg>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={{ color, fontSize: 16, fontWeight: '600' }}
                    >
                      {r.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="head"
                      style={{ color: muted, fontSize: 12 }}
                    >
                      {r.count} {en ? 'items' : '本'}
                    </Text>
                  </View>
                </Pressable>
                {i > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={(en ? 'Move to top ' : '置顶') + r.name}
                    onPress={() => move(r.id, 0)}
                    style={{ padding: 8 }}
                  >
                    <Svg width={22} height={22} viewBox="0 0 24 24">
                      <Path
                        fill={accent}
                        d="M5 4h14v2H5zm7 4 7 7-1.4 1.4-4.6-4.6V21h-2v-9.2l-4.6 4.6L5 15z"
                      />
                    </Svg>
                  </Pressable>
                )}
                <View
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel={r.name}
                  accessibilityActions={[
                    { name: 'increment' },
                    { name: 'decrement' },
                  ]}
                  onAccessibilityAction={e =>
                    move(
                      r.id,
                      i + (e.nativeEvent.actionName === 'increment' ? 1 : -1),
                    )
                  }
                  onStartShouldSetResponder={() => true}
                  onResponderTerminationRequest={() => false}
                  onResponderGrant={e => start(r.id, i, e.nativeEvent.pageY)}
                  onResponderRelease={end}
                  onResponderTerminate={end}
                  style={{ padding: 11 }}
                >
                  <Svg width={22} height={22} viewBox="0 0 24 24">
                    <Path fill={muted} d="M3 9h18v2H3zm0 4h18v2H3z" />
                  </Svg>
                </View>
              </View>
            ))}
          </ScrollView>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'flex-end',
              marginTop: 12,
              flexWrap: 'wrap',
            }}
          >
            {action(
              en ? 'Reset order' : '恢复默认',
              () => apply(null),
              !changed,
            )}
            {action(en ? 'Cancel' : '取消', close)}
            {action(
              en ? 'Apply' : '应用',
              () => apply(draft.map(r => r.id)),
              !draft.length,
              true,
            )}
          </View>
        </View>
      </View>
    </InTreeOverlay>
  );
}
