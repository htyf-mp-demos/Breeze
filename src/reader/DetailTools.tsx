import {useCalm} from '../ui/useCalm';
import React, { useState, useRef } from 'react';
import { Text } from '../ui/AppText';
import { View, Pressable, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { InTreeOverlay } from '../ui/InTreeOverlay';
const icons = {
  home: 'M3 10 12 3l9 7v10H15v-7H9v7H3z',
  bell: 'M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0',
  active: 'M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0M2 7l2-4m16 0 2 4',
  off: 'M3 3l18 18M6 6a7 7 0 0 0-1 4v4l-2 3h14m2-4v-3a7 7 0 0 0-9-7M10 20q2 3 4 0',
  more: 'M5 12h.1m6.9 0h.1m6.9 0h.1',
  edit: 'M4 16 17 3l4 4L8 20H4zM14 6l4 4',
  save: 'M3 15v5h18v-5M12 3v12m-5-5 5 5 5-5',
};
type Action = { icon: keyof typeof icons; label: string; run: () => void };
export function DetailTools({
  english,
  dark,
  following,
  disabled,
  onHome,
  onFollow,
  onEdit,
  onExport,
}: {
  english: boolean;
  dark: boolean;
  following: boolean;
  disabled: boolean;
  onHome: () => void;
  onFollow: () => void;
  onEdit?: () => void;
  onExport?: () => void;
}) {
  const c = useCalm(dark),
    t = (zh: string, en: string) => (english ? en : zh);
  const [anchor, setAnchor] = useState<{ right: number; top: number } | null>(
    null,
  );
  const trigger = useRef<React.ComponentRef<typeof View>>(null),
    window = useWindowDimensions();
  const follow = following ? t('取消追更', 'Unfollow') : t('追更', 'Follow');
  const menu: Action[] = [
    { icon: following ? 'off' : 'active', label: follow, run: onFollow },
  ];
  if (onEdit)
    menu.push({
      icon: 'edit',
      label: t('编辑漫画', 'Edit comic'),
      run: onEdit,
    });
  if (onExport)
    menu.push({
      icon: 'save',
      label: t('导出漫画', 'Export comic'),
      run: onExport,
    });
  const icon = (name: keyof typeof icons, selected = false) => (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d={icons[name]}
        strokeWidth={name === 'more' ? 4 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        stroke={selected ? c.accent : c.text}
      />
    </Svg>
  );
  const button = (
    name: keyof typeof icons,
    label: string,
    press: () => void,
    selected = false,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={press}
      style={{
        width: 40,
        height: 40,
        opacity: disabled ? 0.45 : 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: selected ? c.accent + '1C' : 'transparent',
        borderRadius: 13,
      }}
    >
      {icon(name, selected)}
    </Pressable>
  );
  function open() {
    if (!trigger.current?.measureInWindow) {
      setAnchor({ right: 10, top: 60 });
      return;
    }
    trigger.current.measureInWindow((x, y, w, h) =>
      setAnchor({ right: Math.max(8, window.width - x - w), top: y + h + 4 }),
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {button('home', t('首页', 'Home'), onHome)}
      {button(following ? 'active' : 'bell', follow, onFollow, following)}
      <View ref={trigger} collapsable={false}>
        {button('more', t('更多', 'More'), open)}
      </View>
      {anchor && (
        <InTreeOverlay fullScreen onRequestClose={() => setAnchor(null)}>
          <Pressable
            style={{ flex: 1 }}
            accessibilityLabel={t('关闭', 'Close')}
            onPress={() => setAnchor(null)}
          />
          <View
            style={{
              position: 'absolute',
              top: Math.max(
                0,
                Math.min(anchor.top, window.height - menu.length * 48 - 20),
              ),
              right: Math.min(anchor.right, Math.max(0, window.width - 200)),
              width: 192,
              padding: 6,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.surface,
              elevation: 9,
              shadowColor: '#000',
              shadowOpacity: 0.14,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
            }}
          >
            {menu.map(item => (
              <Pressable
                key={item.icon}
                accessibilityRole="menuitem"
                accessibilityLabel={item.label}
                disabled={disabled}
                onPress={() => {
                  setAnchor(null);
                  item.run();
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  height: 48,
                  gap: 12,
                  paddingHorizontal: 12,
                }}
              >
                {icon(item.icon)}
                <Text style={{ color: c.text, fontSize: 15 }}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </InTreeOverlay>
      )}
    </View>
  );
}
